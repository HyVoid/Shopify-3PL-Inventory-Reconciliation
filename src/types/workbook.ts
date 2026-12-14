export type SheetId =
  | 'dashboard'
  | 'config-master'
  | 'import-shopify'
  | 'import-wms'
  | 'import-3pl'
  | 'calc-engine';

export type ImportNodeType = 'shopify' | 'wms' | 'tpl';

export type BulkCsvTarget = 'config' | 'shopify' | 'wms' | 'tpl';

export interface GlobalConfig {
  cutOffTime: string;
  qtyWarningThreshold: number; // default 5 units (|variance| > 5)
  rateWarningThresholdPct: number; // default 1.0 (%) (variance rate > 1%)
  slaAllowancePct: number; // default 0.2 (%) (3PL contractual SLA)
}

export interface SkuMasterItem {
  id: string;
  sku: string;
  productName: string;
  category: string;
  unitCost: number;
  customQtyThreshold: number | null;
}

export interface RawImportRow {
  id: string;
  rawSku: string;
  location: string;
  quantity: string; // Kept as string in raw staging to mirror messy exports
  referenceNote: string;
}

export interface WorkbookData {
  config: GlobalConfig;
  skuMaster: SkuMasterItem[];
  importShopify: RawImportRow[];
  importWms: RawImportRow[];
  import3pl: RawImportRow[];
}

export type ReconciliationStatus = 'Action Required' | 'Within SLA' | 'Aligned';

export type PrimaryRiskNode = '3PL' | 'WMS' | 'Both' | 'Aligned';

export interface ReconciledRow {
  id: string;
  sku: string;
  productName: string;
  category: string;
  unitCost: number;
  effectiveQtyThreshold: number;
  shopifyQty: number;
  wmsQty: number;
  tplQty: number;
  wmsVariance: number; // Q_sh - Q_wms
  wmsVarianceRate: number; // |ΔQ_wms| / Q_sh (0..1+)
  wmsShrinkageUnits: number; // max(0, ΔQ_wms)
  wmsFinancialLoss: number; // max(0, ΔQ_wms) * C_unit
  tplVariance: number; // Q_sh - Q_3pl
  tplVarianceRate: number; // |ΔQ_3pl| / Q_sh (0..1+)
  tplShrinkageUnits: number; // max(0, ΔQ_3pl)
  tplFinancialLoss: number; // max(0, ΔQ_3pl) * C_unit
  totalShrinkageUnits: number;
  totalFinancialLoss: number;
  wmsBreached: boolean;
  tplBreached: boolean;
  isAnomaly: boolean;
  primaryRiskNode: PrimaryRiskNode;
  status: ReconciliationStatus;
  shopifyRowCount: number;
  wmsRowCount: number;
  tplRowCount: number;
}

export interface UnmappedSkuRow {
  cleanedSku: string;
  shopifyQty: number;
  wmsQty: number;
  tplQty: number;
  sources: string[];
}

export interface ReconciliationSummary {
  totalSkus: number;
  anomalyCount: number;
  alignedCount: number;
  withinSlaCount: number;
  unmappedCount: number;
  totalShopifyUnits: number;
  totalWmsUnits: number;
  totalTplUnits: number;
  totalWmsShrinkageUnits: number;
  totalTplShrinkageUnits: number;
  totalVarianceUnits: number; // total shrinkage units across 3PL + WMS
  totalAbsVarianceUnits: number; // sum of |ΔQ_3pl| + |ΔQ_wms|
  totalWmsLoss: number;
  totalTplLoss: number;
  totalFinancialLoss: number;
  wmsVarianceRate: number; // totalWmsShrinkageUnits / totalShopifyUnits
  tplVarianceRate: number; // totalTplShrinkageUnits / totalShopifyUnits
  tplSlaBreached: boolean;
  wmsRateBreached: boolean;
  tplSlaAllowanceUnits: number;
  tplClaimableLoss: number;
  tplLossShare: number; // 0..1
  wmsLossShare: number; // 0..1
  topLossSkus: ReconciledRow[];
  highestLossSku: ReconciledRow | null;
  cleanedRowsStats: {
    shopify: { total: number; valid: number; blank: number; normalized: number };
    wms: { total: number; valid: number; blank: number; normalized: number };
    tpl: { total: number; valid: number; blank: number; normalized: number };
  };
}

export interface BackupEnvelope {
  app: 'Theseus Workshop - Multi-Node Inventory Reconciliation';
  schemaVersion: 1;
  exportedAt: string;
  data: WorkbookData;
}
