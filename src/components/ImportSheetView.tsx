import { Eraser, FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import type { ImportNodeType, RawImportRow, SkuMasterItem } from '../types/workbook';
import { formatNumber } from '../utils/io';
import { normalizeSku, parseRawQuantity } from '../utils/reconciliation';

interface ImportSheetViewProps {
  node: ImportNodeType;
  rows: RawImportRow[];
  skuMaster: SkuMasterItem[];
  stats: { total: number; valid: number; blank: number; normalized: number };
  onUpdateRow: (id: string, patch: Partial<RawImportRow>) => void;
  onAddRow: () => void;
  onDeleteRow: (id: string) => void;
  onRemoveBlankRows: () => void;
  onOpenCsvImport: () => void;
}

const NODE_META: Record<
  ImportNodeType,
  {
    sheetLabel: string;
    locationLabel: string;
    qtyLabel: string;
    noteLabel: string;
    guidance: string;
  }
> = {
  shopify: {
    sheetLabel: 'Import_Shopify',
    locationLabel: 'Channel / Location',
    qtyLabel: 'Available Qty (Q_sh)',
    noteLabel: 'Export Reference',
    guidance:
      'Paste or edit raw Shopify inventory exports here. Blank spacer rows are safely ignored and lowercase/padded SKUs are auto-normalized via TRIM(UPPER()).',
  },
  wms: {
    sheetLabel: 'Import_WMS',
    locationLabel: 'Warehouse Bin / Zone',
    qtyLabel: 'On-Hand Qty (Q_wms)',
    noteLabel: 'Cycle Count Note',
    guidance:
      'Paste or edit raw Own Warehouse (WMS) exports. Multiple rows sharing the same cleaned SKU across split bins are automatically summed in Calc Engine.',
  },
  tpl: {
    sheetLabel: 'Import_3PL',
    locationLabel: '3PL Facility Hub',
    qtyLabel: 'Physical Qty (Q_3pl)',
    noteLabel: 'Audit / Damage Note',
    guidance:
      'Paste or edit raw 3PL physical inventory counts. Unmapped SKUs missing from Config Master are flagged immediately for review.',
  },
};

export function ImportSheetView({
  node,
  rows,
  skuMaster,
  stats,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onRemoveBlankRows,
  onOpenCsvImport,
}: ImportSheetViewProps) {
  const meta = NODE_META[node];
  const masterSet = new Set(skuMaster.map((m) => normalizeSku(m.sku)).filter(Boolean));

  const totalUnits = rows.reduce((sum, r) => {
    if (!normalizeSku(r.rawSku)) return sum;
    return sum + parseRawQuantity(r.quantity);
  }, 0);

  return (
    <div className="view-animate-in space-y-6">
      {/* Staging Sheet Summary Strip */}
      <div className="tw-insight-block px-5 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div
            className="text-[11px] font-semibold uppercase"
            style={{ color: 'var(--accent)', letterSpacing: 'var(--tracking-label)' }}
          >
            {meta.sheetLabel} · Automated Cleaning Pipeline Active
          </div>
          <p className="m-0 mt-1 text-[13px]" style={{ color: 'var(--brand)' }}>
            {meta.guidance}
          </p>
          <div
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] tabular-nums"
            style={{ color: 'var(--muted)' }}
          >
            <span>
              Total rows: <strong style={{ color: 'var(--brand)' }}>{stats.total}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Active SKU rows: <strong style={{ color: 'var(--brand)' }}>{stats.valid}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Blank rows ignored: <strong style={{ color: 'var(--brand)' }}>{stats.blank}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Auto-cleaned SKUs: <strong style={{ color: 'var(--accent)' }}>{stats.normalized}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Total units: <strong style={{ color: 'var(--brand)' }}>{formatNumber(totalUnits)}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={onOpenCsvImport} className="tw-btn tw-btn-accent">
            <FileSpreadsheet size={14} aria-hidden="true" />
            <span>Import CSV to Sheet</span>
          </button>
          {stats.blank > 0 && (
            <button
              type="button"
              onClick={onRemoveBlankRows}
              className="tw-btn tw-btn-secondary"
            >
              <Eraser size={14} aria-hidden="true" />
              <span>Remove Blank Rows ({stats.blank})</span>
            </button>
          )}
          <button type="button" onClick={onAddRow} className="tw-btn tw-btn-primary">
            <Plus size={14} aria-hidden="true" />
            <span>Add Row</span>
          </button>
        </div>
      </div>

      {/* Raw Staging Table */}
      <div className="tw-table-card">
        <div className="overflow-x-auto">
          <table className="tw-table">
            <thead>
              <tr>
                <th className="text-right" style={{ width: '56px' }}>
                  Row
                </th>
                <th className="text-left">Raw SKU (Editable)</th>
                <th className="text-left">Cleaned SKU</th>
                <th className="text-left">{meta.locationLabel}</th>
                <th className="text-right">{meta.qtyLabel}</th>
                <th className="text-left">{meta.noteLabel}</th>
                <th className="text-left">Match State</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center" style={{ color: 'var(--muted)' }}>
                    This import staging sheet is empty. Click &ldquo;Import CSV to Sheet&rdquo; or
                    &ldquo;Add Row&rdquo; to stage inventory counts.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const cleaned = normalizeSku(row.rawSku);
                  const isBlank = cleaned === '';
                  const wasCleaned = !isBlank && cleaned !== row.rawSku;
                  const isUnmapped = !isBlank && !masterSet.has(cleaned);
                  const numericQty = parseRawQuantity(row.quantity);
                  const isInvalidNum =
                    !isBlank &&
                    row.quantity.trim() !== '' &&
                    !Number.isFinite(Number(row.quantity.replace(/,/g, '').trim()));

                  return (
                    <tr key={row.id} className={isUnmapped || isInvalidNum ? 'tw-row-anomaly' : undefined}>
                      <td
                        className="text-right tabular-nums text-[12px]"
                        style={{ color: 'var(--muted)' }}
                      >
                        {index + 1}
                      </td>
                      <td className="text-left min-w-[155px]">
                        <input
                          type="text"
                          aria-label={`Row ${index + 1} raw SKU`}
                          value={row.rawSku}
                          placeholder="(blank row)"
                          onChange={(e) => onUpdateRow(row.id, { rawSku: e.target.value })}
                          className="tw-input px-2.5 py-1 w-full font-mono text-[12.5px]"
                        />
                      </td>
                      <td className="text-left min-w-[130px]">
                        {isBlank ? (
                          <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                            —
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold" style={{ color: 'var(--brand)' }}>
                              {cleaned}
                            </span>
                            {wasCleaned && (
                              <span
                                className="text-[10.5px] font-medium"
                                style={{ color: 'var(--accent)' }}
                                title="Spaces trimmed and converted to uppercase"
                              >
                                cleaned
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="text-left min-w-[140px]">
                        <input
                          type="text"
                          aria-label={`Row ${index + 1} ${meta.locationLabel}`}
                          value={row.location}
                          onChange={(e) => onUpdateRow(row.id, { location: e.target.value })}
                          className="tw-input px-2.5 py-1 w-full"
                        />
                      </td>
                      <td className="text-right min-w-[115px]">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Row ${index + 1} ${meta.qtyLabel}`}
                          value={row.quantity}
                          onChange={(e) => onUpdateRow(row.id, { quantity: e.target.value })}
                          className="tw-input px-2.5 py-1 w-full text-right tabular-nums"
                        />
                        {isInvalidNum && (
                          <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--danger)' }}>
                            Parsed as {numericQty}
                          </div>
                        )}
                      </td>
                      <td className="text-left min-w-[190px]">
                        <input
                          type="text"
                          aria-label={`Row ${index + 1} ${meta.noteLabel}`}
                          value={row.referenceNote}
                          onChange={(e) => onUpdateRow(row.id, { referenceNote: e.target.value })}
                          className="tw-input px-2.5 py-1 w-full"
                        />
                      </td>
                      <td className="text-left">
                        {isBlank ? (
                          <span className="tw-badge tw-badge-neutral">Blank (Ignored)</span>
                        ) : isUnmapped ? (
                          <span className="tw-badge tw-badge-danger">Unmapped SKU</span>
                        ) : (
                          <span className="tw-badge tw-badge-neutral">Matched</span>
                        )}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRow(row.id)}
                          className="tw-btn tw-btn-secondary p-1.5"
                          aria-label={`Delete row ${index + 1}`}
                          title="Delete row"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
