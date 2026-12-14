import type {
  PrimaryRiskNode,
  RawImportRow,
  ReconciledRow,
  ReconciliationStatus,
  ReconciliationSummary,
  UnmappedSkuRow,
  WorkbookData,
} from '../types/workbook';

/**
 * Mirrors Excel formula: =TRIM(UPPER(rawSku))
 * Strips leading/trailing whitespace, collapses accidental internal tabs/NBSPs,
 * and standardizes to uppercase.
 */
export function normalizeSku(rawSku: string): string {
  return rawSku.replace(/\u00A0/g, ' ').trim().toUpperCase();
}

/**
 * Parses a raw quantity cell safely (handles commas, spaces, empty strings).
 */
export function parseRawQuantity(rawValue: string | number): number {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : 0;
  }
  const cleaned = String(rawValue ?? '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface NodeAggregate {
  qtyBySku: Map<string, number>;
  rowCountBySku: Map<string, number>;
  stats: {
    total: number;
    valid: number;
    blank: number;
    normalized: number;
  };
}

/**
 * Aggregates raw messy export rows by cleaned SKU (Excel SUMIFS + TRIM/UPPER semantics).
 * Blank SKU rows are ignored cleanly.
 */
export function aggregateNodeQuantities(rows: RawImportRow[]): NodeAggregate {
  const qtyBySku = new Map<string, number>();
  const rowCountBySku = new Map<string, number>();
  let valid = 0;
  let blank = 0;
  let normalized = 0;

  for (const row of rows) {
    const cleaned = normalizeSku(row.rawSku);
    if (!cleaned) {
      blank += 1;
      continue;
    }
    valid += 1;
    if (cleaned !== row.rawSku) {
      normalized += 1;
    }
    const qty = parseRawQuantity(row.quantity);
    qtyBySku.set(cleaned, (qtyBySku.get(cleaned) ?? 0) + qty);
    rowCountBySku.set(cleaned, (rowCountBySku.get(cleaned) ?? 0) + 1);
  }

  return {
    qtyBySku,
    rowCountBySku,
    stats: {
      total: rows.length,
      valid,
      blank,
      normalized,
    },
  };
}

export interface ReconciliationResult {
  rows: ReconciledRow[];
  unmapped: UnmappedSkuRow[];
  summary: ReconciliationSummary;
}

/**
 * Core Calc_Engine formula evaluation:
 * - WMS Variance (ΔQ_wms) = Q_sh - Q_wms
 * - 3PL Variance (ΔQ_3pl) = Q_sh - Q_3pl
 * - Variance Rate = Q_sh > 0 ? |ΔQ| / Q_sh : (ΔQ !== 0 ? 1 : 0)
 * - Financial Loss (WMS) = max(0, ΔQ_wms) * C_unit
 * - Financial Loss (3PL) = max(0, ΔQ_3pl) * C_unit
 * - Anomaly Breach: |ΔQ| > effectiveQtyThreshold OR varianceRate > (rateWarningThresholdPct / 100)
 */
export function computeReconciliation(data: WorkbookData): ReconciliationResult {
  const shAgg = aggregateNodeQuantities(data.importShopify);
  const wmsAgg = aggregateNodeQuantities(data.importWms);
  const tplAgg = aggregateNodeQuantities(data.import3pl);

  const rateThreshold = Math.max(0, data.config.rateWarningThresholdPct) / 100;
  const slaRate = Math.max(0, data.config.slaAllowancePct) / 100;
  const globalQtyThreshold = Math.max(0, data.config.qtyWarningThreshold);

  const masterSkuSet = new Set<string>();
  const rows: ReconciledRow[] = [];

  for (const item of data.skuMaster) {
    const sku = normalizeSku(item.sku);
    if (!sku) continue;
    masterSkuSet.add(sku);

    const unitCost = Math.max(0, Number.isFinite(item.unitCost) ? item.unitCost : 0);
    const effectiveQtyThreshold =
      item.customQtyThreshold !== null && Number.isFinite(item.customQtyThreshold)
        ? Math.max(0, item.customQtyThreshold)
        : globalQtyThreshold;

    const shopifyQty = shAgg.qtyBySku.get(sku) ?? 0;
    const wmsQty = wmsAgg.qtyBySku.get(sku) ?? 0;
    const tplQty = tplAgg.qtyBySku.get(sku) ?? 0;

    const wmsVariance = shopifyQty - wmsQty;
    const tplVariance = shopifyQty - tplQty;

    const wmsVarianceRate =
      shopifyQty > 0 ? Math.abs(wmsVariance) / shopifyQty : wmsVariance !== 0 ? 1 : 0;
    const tplVarianceRate =
      shopifyQty > 0 ? Math.abs(tplVariance) / shopifyQty : tplVariance !== 0 ? 1 : 0;

    const wmsShrinkageUnits = Math.max(0, wmsVariance);
    const tplShrinkageUnits = Math.max(0, tplVariance);

    const wmsFinancialLoss = roundCurrency(wmsShrinkageUnits * unitCost);
    const tplFinancialLoss = roundCurrency(tplShrinkageUnits * unitCost);
    const totalShrinkageUnits = wmsShrinkageUnits + tplShrinkageUnits;
    const totalFinancialLoss = roundCurrency(wmsFinancialLoss + tplFinancialLoss);

    const wmsBreached =
      Math.abs(wmsVariance) > effectiveQtyThreshold || wmsVarianceRate > rateThreshold;
    const tplBreached =
      Math.abs(tplVariance) > effectiveQtyThreshold || tplVarianceRate > rateThreshold;
    const isAnomaly = wmsBreached || tplBreached;

    let primaryRiskNode: PrimaryRiskNode = 'Aligned';
    if (wmsBreached && tplBreached) {
      primaryRiskNode = 'Both';
    } else if (tplBreached) {
      primaryRiskNode = '3PL';
    } else if (wmsBreached) {
      primaryRiskNode = 'WMS';
    } else if (tplVariance !== 0 && wmsVariance !== 0) {
      primaryRiskNode = tplFinancialLoss >= wmsFinancialLoss ? '3PL' : 'WMS';
    } else if (tplVariance !== 0) {
      primaryRiskNode = '3PL';
    } else if (wmsVariance !== 0) {
      primaryRiskNode = 'WMS';
    }

    let status: ReconciliationStatus = 'Aligned';
    if (isAnomaly) {
      status = 'Action Required';
    } else if (wmsVariance !== 0 || tplVariance !== 0) {
      status = 'Within SLA';
    }

    rows.push({
      id: item.id,
      sku,
      productName: item.productName.trim() || 'Unnamed Product',
      category: item.category.trim() || 'General',
      unitCost,
      effectiveQtyThreshold,
      shopifyQty,
      wmsQty,
      tplQty,
      wmsVariance,
      wmsVarianceRate,
      wmsShrinkageUnits,
      wmsFinancialLoss,
      tplVariance,
      tplVarianceRate,
      tplShrinkageUnits,
      tplFinancialLoss,
      totalShrinkageUnits,
      totalFinancialLoss,
      wmsBreached,
      tplBreached,
      isAnomaly,
      primaryRiskNode,
      status,
      shopifyRowCount: shAgg.rowCountBySku.get(sku) ?? 0,
      wmsRowCount: wmsAgg.rowCountBySku.get(sku) ?? 0,
      tplRowCount: tplAgg.rowCountBySku.get(sku) ?? 0,
    });
  }

  // Detect any cleaned SKUs present in import sheets that are missing from Config_Master
  const allImportedSkus = new Set<string>([
    ...shAgg.qtyBySku.keys(),
    ...wmsAgg.qtyBySku.keys(),
    ...tplAgg.qtyBySku.keys(),
  ]);

  const unmapped: UnmappedSkuRow[] = [];
  for (const sku of allImportedSkus) {
    if (!masterSkuSet.has(sku)) {
      const sources: string[] = [];
      if (shAgg.qtyBySku.has(sku)) sources.push('Shopify');
      if (wmsAgg.qtyBySku.has(sku)) sources.push('WMS');
      if (tplAgg.qtyBySku.has(sku)) sources.push('3PL');
      unmapped.push({
        cleanedSku: sku,
        shopifyQty: shAgg.qtyBySku.get(sku) ?? 0,
        wmsQty: wmsAgg.qtyBySku.get(sku) ?? 0,
        tplQty: tplAgg.qtyBySku.get(sku) ?? 0,
        sources,
      });
    }
  }
  unmapped.sort((a, b) => a.cleanedSku.localeCompare(b.cleanedSku));

  // Aggregate Dashboard KPIs
  let totalShopifyUnits = 0;
  let totalWmsUnits = 0;
  let totalTplUnits = 0;
  let totalWmsShrinkageUnits = 0;
  let totalTplShrinkageUnits = 0;
  let totalAbsVarianceUnits = 0;
  let totalWmsLoss = 0;
  let totalTplLoss = 0;
  let anomalyCount = 0;
  let alignedCount = 0;
  let withinSlaCount = 0;

  for (const row of rows) {
    totalShopifyUnits += row.shopifyQty;
    totalWmsUnits += row.wmsQty;
    totalTplUnits += row.tplQty;
    totalWmsShrinkageUnits += row.wmsShrinkageUnits;
    totalTplShrinkageUnits += row.tplShrinkageUnits;
    totalAbsVarianceUnits += Math.abs(row.wmsVariance) + Math.abs(row.tplVariance);
    totalWmsLoss += row.wmsFinancialLoss;
    totalTplLoss += row.tplFinancialLoss;
    if (row.status === 'Action Required') anomalyCount += 1;
    else if (row.status === 'Aligned') alignedCount += 1;
    else withinSlaCount += 1;
  }

  totalWmsLoss = roundCurrency(totalWmsLoss);
  totalTplLoss = roundCurrency(totalTplLoss);
  const totalFinancialLoss = roundCurrency(totalWmsLoss + totalTplLoss);
  const totalVarianceUnits = totalWmsShrinkageUnits + totalTplShrinkageUnits;

  const wmsVarianceRate =
    totalShopifyUnits > 0 ? totalWmsShrinkageUnits / totalShopifyUnits : 0;
  const tplVarianceRate =
    totalShopifyUnits > 0 ? totalTplShrinkageUnits / totalShopifyUnits : 0;

  const tplSlaBreached = tplVarianceRate > slaRate && totalTplShrinkageUnits > 0;
  const wmsRateBreached = wmsVarianceRate > rateThreshold && totalWmsShrinkageUnits > 0;

  const tplSlaAllowanceUnits = totalShopifyUnits * slaRate;
  // Claimable 3PL loss proportional to excess above contractual SLA rate
  const tplClaimableLoss =
    tplSlaBreached && tplVarianceRate > 0
      ? roundCurrency(totalTplLoss * ((tplVarianceRate - slaRate) / tplVarianceRate))
      : 0;

  const tplLossShare = totalFinancialLoss > 0 ? totalTplLoss / totalFinancialLoss : 0;
  const wmsLossShare = totalFinancialLoss > 0 ? totalWmsLoss / totalFinancialLoss : 0;

  const topLossSkus = [...rows]
    .filter((r) => r.totalFinancialLoss > 0)
    .sort((a, b) => b.totalFinancialLoss - a.totalFinancialLoss)
    .slice(0, 10);

  const summary: ReconciliationSummary = {
    totalSkus: rows.length,
    anomalyCount,
    alignedCount,
    withinSlaCount,
    unmappedCount: unmapped.length,
    totalShopifyUnits,
    totalWmsUnits,
    totalTplUnits,
    totalWmsShrinkageUnits,
    totalTplShrinkageUnits,
    totalVarianceUnits,
    totalAbsVarianceUnits,
    totalWmsLoss,
    totalTplLoss,
    totalFinancialLoss,
    wmsVarianceRate,
    tplVarianceRate,
    tplSlaBreached,
    wmsRateBreached,
    tplSlaAllowanceUnits,
    tplClaimableLoss,
    tplLossShare,
    wmsLossShare,
    topLossSkus,
    highestLossSku: topLossSkus[0] ?? null,
    cleanedRowsStats: {
      shopify: shAgg.stats,
      wms: wmsAgg.stats,
      tpl: tplAgg.stats,
    },
  };

  return { rows, unmapped, summary };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
