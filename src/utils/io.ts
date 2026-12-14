import type {
  BackupEnvelope,
  BulkCsvTarget,
  RawImportRow,
  ReconciledRow,
  SkuMasterItem,
  WorkbookData,
} from '../types/workbook';

export function formatCurrency(value: number): string {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatWholeCurrency(value: number): string {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatSignedNumber(value: number): string {
  if (value > 0) return `+${value.toLocaleString('en-US')}`;
  if (value < 0) return value.toLocaleString('en-US');
  return '0';
}

export function formatPercent(ratio: number, decimals = 2): string {
  return `${(ratio * 100).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Not yet saved';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped double quotes, and CRLF/LF line endings.
 */
export function parseCsvText(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const input = csvText.replace(/^\uFEFF/, ''); // strip UTF-8 BOM

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

export type BulkCsvParseResult =
  | {
      ok: true;
      target: 'config';
      items: SkuMasterItem[];
      skippedRows: number;
      warnings: string[];
    }
  | {
      ok: true;
      target: 'shopify' | 'wms' | 'tpl';
      rows: RawImportRow[];
      skippedRows: number;
      warnings: string[];
    }
  | {
      ok: false;
      error: string;
    };

function findHeaderIndex(headers: string[], aliases: string[]): number {
  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const alias of aliases) {
    const idx = normalizedHeaders.indexOf(alias);
    if (idx !== -1) return idx;
  }
  for (let i = 0; i < normalizedHeaders.length; i += 1) {
    if (aliases.some((alias) => normalizedHeaders[i].includes(alias))) {
      return i;
    }
  }
  return -1;
}

/**
 * Parses messy CSV uploads for any of the editable workbook sheets.
 * Supports up to 30 leading blank or metadata rows before detecting headers.
 */
export function parseBulkCsvForSheet(
  target: BulkCsvTarget,
  csvText: string
): BulkCsvParseResult {
  if (!csvText.trim()) {
    return { ok: false, error: 'CSV input is empty. Paste CSV rows or upload a .csv file.' };
  }

  const matrix = parseCsvText(csvText);
  if (matrix.length === 0) {
    return { ok: false, error: 'No rows could be parsed from the provided CSV.' };
  }

  // Scan up to first 31 rows to locate a recognizable header row
  const skuAliases = ['sku', 'variantsku', 'itemcode', 'productsku', 'skucode', 'rawsku'];
  const qtyAliases = ['qty', 'quantity', 'available', 'onhand', 'physicalqty', 'stock', 'count', 'units'];
  const costAliases = ['unitcost', 'cost', 'cunit', 'unitprice', 'cogs'];
  const nameAliases = ['productname', 'name', 'title', 'itemname', 'description'];
  const catAliases = ['category', 'group', 'department', 'type'];
  const locAliases = ['location', 'warehouse', 'bin', 'facility', 'zone', 'channel'];
  const noteAliases = ['note', 'notes', 'referencenote', 'remarks', 'lastcountdate', 'comment'];
  const threshAliases = ['customqtythreshold', 'threshold', 'qtythreshold'];

  let headerRowIdx = -1;
  const maxScan = Math.min(matrix.length, 31);
  for (let i = 0; i < maxScan; i += 1) {
    const row = matrix[i];
    if (findHeaderIndex(row, skuAliases) !== -1) {
      headerRowIdx = i;
      break;
    }
  }

  const warnings: string[] = [];
  const hasHeader = headerRowIdx !== -1;
  const startRow = hasHeader ? headerRowIdx + 1 : 0;
  const headerRow = hasHeader ? matrix[headerRowIdx] : [];
  let skippedRows = hasHeader ? headerRowIdx : 0;

  if (target === 'config') {
    const skuIdx = hasHeader ? findHeaderIndex(headerRow, skuAliases) : 0;
    const nameIdx = hasHeader ? findHeaderIndex(headerRow, nameAliases) : 1;
    const costIdx = hasHeader ? findHeaderIndex(headerRow, costAliases) : 2;
    const catIdx = hasHeader ? findHeaderIndex(headerRow, catAliases) : 3;
    const threshIdx = hasHeader ? findHeaderIndex(headerRow, threshAliases) : -1;

    if (hasHeader && costIdx === -1) {
      return {
        ok: false,
        error:
          'Config Master CSV requires a Unit Cost column (e.g. "Unit Cost", "Cost", or "COGS").',
      };
    }

    const items: SkuMasterItem[] = [];
    for (let r = startRow; r < matrix.length; r += 1) {
      const cells = matrix[r];
      const rawSku = (cells[skuIdx] ?? '').trim();
      if (!rawSku) {
        skippedRows += 1;
        continue;
      }
      const rawCost = (cells[costIdx] ?? '').replace(/[$,\s]/g, '');
      const parsedCost = Number(rawCost);
      if (!Number.isFinite(parsedCost) || parsedCost < 0) {
        warnings.push(`Row ${r + 1} (${rawSku}): invalid unit cost "${cells[costIdx] ?? ''}", defaulted to $0.00.`);
      }
      const rawThresh = threshIdx !== -1 ? (cells[threshIdx] ?? '').trim() : '';
      const parsedThresh = rawThresh ? Number(rawThresh) : null;

      items.push({
        id: `csv-cfg-${Date.now()}-${r}`,
        sku: rawSku.toUpperCase(),
        productName: (nameIdx !== -1 ? cells[nameIdx] : '')?.trim() || rawSku.toUpperCase(),
        category: (catIdx !== -1 ? cells[catIdx] : '')?.trim() || 'General',
        unitCost: Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0,
        customQtyThreshold:
          parsedThresh !== null && Number.isFinite(parsedThresh) && parsedThresh >= 0
            ? parsedThresh
            : null,
      });
    }

    if (items.length === 0) {
      return {
        ok: false,
        error: 'No valid SKU rows found. Ensure your CSV includes SKU, Product Name, and Unit Cost columns.',
      };
    }

    return { ok: true, target: 'config', items, skippedRows, warnings };
  }

  // Import sheets (Shopify / WMS / 3PL)
  const skuIdx = hasHeader ? findHeaderIndex(headerRow, skuAliases) : 0;
  const qtyIdx = hasHeader ? findHeaderIndex(headerRow, qtyAliases) : 1;
  const locIdx = hasHeader ? findHeaderIndex(headerRow, locAliases) : 2;
  const noteIdx = hasHeader ? findHeaderIndex(headerRow, noteAliases) : 3;

  if (hasHeader && qtyIdx === -1) {
    return {
      ok: false,
      error:
        'Import CSV requires a Quantity column (e.g. "Quantity", "Qty", "Available", "On Hand", or "Physical Qty").',
    };
  }

  const rows: RawImportRow[] = [];
  for (let r = startRow; r < matrix.length; r += 1) {
    const cells = matrix[r];
    const allEmpty = cells.every((c) => !c.trim());
    if (allEmpty) {
      // Preserve blank rows up to a reasonable count or skip purely trailing blank lines
      skippedRows += 1;
      continue;
    }
    const rawSku = cells[skuIdx] ?? '';
    const quantity = (cells[qtyIdx] ?? '').trim();
    const numericCheck = Number(quantity.replace(/,/g, ''));
    if (rawSku.trim() && quantity && !Number.isFinite(numericCheck)) {
      warnings.push(`Row ${r + 1} (${rawSku.trim()}): non-numeric quantity "${quantity}" will evaluate as 0.`);
    }

    rows.push({
      id: `csv-${target}-${Date.now()}-${r}`,
      rawSku,
      location: (locIdx !== -1 ? cells[locIdx] : '')?.trim() || defaultLocationForTarget(target),
      quantity,
      referenceNote: (noteIdx !== -1 ? cells[noteIdx] : '')?.trim() || 'Bulk CSV import',
    });
  }

  if (rows.length === 0) {
    return {
      ok: false,
      error: 'No data rows found in CSV. Check that the file contains SKU and Quantity values.',
    };
  }

  return { ok: true, target, rows, skippedRows, warnings };
}

function defaultLocationForTarget(target: 'shopify' | 'wms' | 'tpl'): string {
  if (target === 'shopify') return 'Online Store';
  if (target === 'wms') return 'Own Warehouse';
  return '3PL Facility';
}

export function serializeBackup(data: WorkbookData): string {
  const envelope: BackupEnvelope = {
    app: 'Theseus Workshop - Multi-Node Inventory Reconciliation',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(envelope, null, 2);
}

export function validateAndParseBackup(
  jsonText: string
): { ok: true; data: WorkbookData; exportedAt?: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid backup exported from this tool.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file structure is invalid: expected a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const candidate = (obj.data && typeof obj.data === 'object' ? obj.data : obj) as Record<
    string,
    unknown
  >;

  if (!candidate.config || typeof candidate.config !== 'object') {
    return { ok: false, error: 'Missing "config" section in backup file.' };
  }

  const cfg = candidate.config as Record<string, unknown>;
  if (
    typeof cfg.qtyWarningThreshold !== 'number' ||
    typeof cfg.rateWarningThresholdPct !== 'number' ||
    typeof cfg.slaAllowancePct !== 'number'
  ) {
    return {
      ok: false,
      error: 'Invalid threshold configuration in backup file. Expected numeric thresholds.',
    };
  }

  const requiredArrays = ['skuMaster', 'importShopify', 'importWms', 'import3pl'] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(candidate[key])) {
      return { ok: false, error: `Missing or malformed "${key}" table in backup file.` };
    }
  }

  const skuMaster = (candidate.skuMaster as unknown[]).map((item, idx) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    if (typeof rec.sku !== 'string' || typeof rec.unitCost !== 'number') {
      throw new Error(`Invalid SKU record at index ${idx}.`);
    }
    return {
      id: typeof rec.id === 'string' && rec.id ? rec.id : `restored-sku-${idx}`,
      sku: rec.sku,
      productName: typeof rec.productName === 'string' ? rec.productName : rec.sku,
      category: typeof rec.category === 'string' ? rec.category : 'General',
      unitCost: rec.unitCost,
      customQtyThreshold:
        typeof rec.customQtyThreshold === 'number' ? rec.customQtyThreshold : null,
    };
  });

  const sanitizeRawRows = (list: unknown[], prefix: string): RawImportRow[] =>
    list.map((item, idx) => {
      const rec = (item ?? {}) as Record<string, unknown>;
      return {
        id: typeof rec.id === 'string' && rec.id ? rec.id : `restored-${prefix}-${idx}`,
        rawSku: typeof rec.rawSku === 'string' ? rec.rawSku : '',
        location: typeof rec.location === 'string' ? rec.location : '',
        quantity:
          typeof rec.quantity === 'string'
            ? rec.quantity
            : typeof rec.quantity === 'number'
              ? String(rec.quantity)
              : '',
        referenceNote: typeof rec.referenceNote === 'string' ? rec.referenceNote : '',
      };
    });

  try {
    const validated: WorkbookData = {
      config: {
        cutOffTime: typeof cfg.cutOffTime === 'string' ? cfg.cutOffTime : '',
        qtyWarningThreshold: cfg.qtyWarningThreshold,
        rateWarningThresholdPct: cfg.rateWarningThresholdPct,
        slaAllowancePct: cfg.slaAllowancePct,
      },
      skuMaster,
      importShopify: sanitizeRawRows(candidate.importShopify as unknown[], 'sh'),
      importWms: sanitizeRawRows(candidate.importWms as unknown[], 'wms'),
      import3pl: sanitizeRawRows(candidate.import3pl as unknown[], 'tpl'),
    };
    return {
      ok: true,
      data: validated,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Backup validation failed.',
    };
  }
}

export function exportReconciliationCsv(rows: ReconciledRow[]): string {
  const header = [
    'SKU',
    'Product Name',
    'Category',
    'Unit Cost ($)',
    'Shopify Qty',
    'WMS Qty',
    '3PL Qty',
    'WMS Variance',
    'WMS Variance Rate (%)',
    'WMS Financial Loss ($)',
    '3PL Variance',
    '3PL Variance Rate (%)',
    '3PL Financial Loss ($)',
    'Total Financial Loss ($)',
    'Primary Risk Node',
    'Status',
  ];

  const escapeCsv = (val: string | number) => {
    const s = String(val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = [header.map(escapeCsv).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.sku,
        r.productName,
        r.category,
        r.unitCost.toFixed(2),
        r.shopifyQty,
        r.wmsQty,
        r.tplQty,
        r.wmsVariance,
        (r.wmsVarianceRate * 100).toFixed(2),
        r.wmsFinancialLoss.toFixed(2),
        r.tplVariance,
        (r.tplVarianceRate * 100).toFixed(2),
        r.tplFinancialLoss.toFixed(2),
        r.totalFinancialLoss.toFixed(2),
        r.primaryRiskNode,
        r.status,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return lines.join('\n');
}
