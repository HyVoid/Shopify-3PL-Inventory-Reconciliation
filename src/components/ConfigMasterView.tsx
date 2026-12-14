import { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { GlobalConfig, ReconciledRow, SkuMasterItem } from '../types/workbook';
import { formatCurrency } from '../utils/io';
import { normalizeSku } from '../utils/reconciliation';

interface ConfigMasterViewProps {
  config: GlobalConfig;
  skuMaster: SkuMasterItem[];
  reconciledRows: ReconciledRow[];
  onUpdateConfig: (patch: Partial<GlobalConfig>) => void;
  onUpdateSku: (id: string, patch: Partial<SkuMasterItem>) => void;
  onAddSku: () => void;
  onDeleteSku: (id: string) => void;
}

export function ConfigMasterView({
  config,
  skuMaster,
  reconciledRows,
  onUpdateConfig,
  onUpdateSku,
  onAddSku,
  onDeleteSku,
}: ConfigMasterViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const lossBySku = new Map(reconciledRows.map((r) => [r.sku, r]));

  const filteredItems = skuMaster.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.sku.toLowerCase().includes(q) ||
      item.productName.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  // Detect duplicate normalized SKUs in Config_Master
  const skuCounts = new Map<string, number>();
  for (const item of skuMaster) {
    const norm = normalizeSku(item.sku);
    if (norm) skuCounts.set(norm, (skuCounts.get(norm) ?? 0) + 1);
  }

  return (
    <div className="view-animate-in space-y-10">
      {/* Global Parameters & SLA Rules */}
      <section aria-label="Global threshold and SLA parameters">
        <div className="tw-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-5">
            <h2
              className="font-heading text-[20px] font-semibold m-0"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
            >
              Global Reconciliation Rules &amp; SLA Parameters
            </h2>
            <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
              Changes in shaded fields propagate instantly across all sheets
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cfg-cutoff"
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
              >
                Snapshot Cut-Off Time
              </label>
              <input
                id="cfg-cutoff"
                type="text"
                value={config.cutOffTime}
                onChange={(e) => onUpdateConfig({ cutOffTime: e.target.value })}
                className="tw-input px-3 py-2 w-full"
                placeholder="YYYY-MM-DD 23:59:59 UTC"
              />
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                Align all node exports to the same cut-off
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cfg-qty-threshold"
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
              >
                Variance Qty Warning (&gt; Units)
              </label>
              <input
                id="cfg-qty-threshold"
                type="number"
                min={0}
                step={1}
                value={config.qtyWarningThreshold}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateConfig({ qtyWarningThreshold: Number.isFinite(val) && val >= 0 ? val : 0 });
                }}
                className="tw-input px-3 py-2 w-full text-right tabular-nums"
              />
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                Flag SKU when |ΔQ| exceeds this count
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cfg-rate-threshold"
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
              >
                Variance Rate Warning (&gt; %)
              </label>
              <input
                id="cfg-rate-threshold"
                type="number"
                min={0}
                step={0.1}
                value={config.rateWarningThresholdPct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateConfig({
                    rateWarningThresholdPct: Number.isFinite(val) && val >= 0 ? val : 0,
                  });
                }}
                className="tw-input px-3 py-2 w-full text-right tabular-nums"
              />
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                Flag SKU when |ΔQ| / Q_sh exceeds this %
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cfg-sla-allowance"
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
              >
                3PL Contractual SLA Allowance (%)
              </label>
              <input
                id="cfg-sla-allowance"
                type="number"
                min={0}
                step={0.05}
                value={config.slaAllowancePct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateConfig({
                    slaAllowancePct: Number.isFinite(val) && val >= 0 ? val : 0,
                  });
                }}
                className="tw-input px-3 py-2 w-full text-right tabular-nums"
              />
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                Shrinkage above this rate triggers claim eligibility
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SKU Cost Matrix Table */}
      <section aria-label="SKU master catalog and unit costs" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              className="font-heading text-[20px] font-semibold m-0"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
            >
              SKU Master &amp; Unit Cost Matrix ({skuMaster.length})
            </h2>
            <p className="m-0 text-[12px]" style={{ color: 'var(--muted)' }}>
              Primary key registry used by Calc Engine for cross-sheet lookup and financial loss calculation.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search
                size={14}
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--muted)' }}
              />
              <input
                type="search"
                aria-label="Filter SKU master table"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU or product..."
                className="pl-8 pr-3 py-1.5 text-[12.5px] rounded-[6px] border"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--brand)',
                  width: '210px',
                }}
              />
            </div>
            <button type="button" onClick={onAddSku} className="tw-btn tw-btn-primary">
              <Plus size={14} aria-hidden="true" />
              <span>Add SKU</span>
            </button>
          </div>
        </div>

        <div className="tw-table-card">
          <div className="overflow-x-auto">
            <table className="tw-table">
              <thead>
                <tr>
                  <th className="text-left">Master SKU</th>
                  <th className="text-left">Product Name</th>
                  <th className="text-left">Category</th>
                  <th className="text-right">Unit Cost ($)</th>
                  <th className="text-right">Custom Qty Limit</th>
                  <th className="text-right">Current Loss ($)</th>
                  <th className="text-left">Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center" style={{ color: 'var(--muted)' }}>
                      No SKU records match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const norm = normalizeSku(item.sku);
                    const isDuplicate = norm !== '' && (skuCounts.get(norm) ?? 0) > 1;
                    const rec = lossBySku.get(norm);

                    return (
                      <tr key={item.id} className={isDuplicate ? 'tw-row-anomaly' : undefined}>
                        <td className="text-left w-[132px]">
                          <input
                            type="text"
                            aria-label={`SKU code for ${item.productName}`}
                            value={item.sku}
                            onChange={(e) => onUpdateSku(item.id, { sku: e.target.value })}
                            className="tw-input px-2.5 py-1 w-full font-medium"
                          />
                          {isDuplicate && (
                            <div className="text-[11px] mt-0.5" style={{ color: 'var(--danger)' }}>
                              Duplicate SKU code
                            </div>
                          )}
                        </td>
                        <td className="text-left min-w-[270px]">
                          <input
                            type="text"
                            aria-label={`Product name for ${item.sku}`}
                            value={item.productName}
                            onChange={(e) => onUpdateSku(item.id, { productName: e.target.value })}
                            className="tw-input px-2.5 py-1 w-full"
                          />
                        </td>
                        <td className="text-left w-[128px]">
                          <input
                            type="text"
                            aria-label={`Category for ${item.sku}`}
                            value={item.category}
                            onChange={(e) => onUpdateSku(item.id, { category: e.target.value })}
                            className="tw-input px-2.5 py-1 w-full"
                          />
                        </td>
                        <td className="text-right w-[100px]">
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            aria-label={`Unit cost in USD for ${item.sku}`}
                            value={item.unitCost}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              onUpdateSku(item.id, {
                                unitCost: Number.isFinite(val) && val >= 0 ? val : 0,
                              });
                            }}
                            className="tw-input px-2.5 py-1 w-full text-right tabular-nums"
                          />
                        </td>
                        <td className="text-right w-[112px]">
                          <input
                            type="number"
                            min={0}
                            step={1}
                            aria-label={`Custom quantity threshold override for ${item.sku}`}
                            value={item.customQtyThreshold ?? ''}
                            placeholder={`${config.qtyWarningThreshold} (Global)`}
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              if (!raw) {
                                onUpdateSku(item.id, { customQtyThreshold: null });
                                return;
                              }
                              const val = Number(raw);
                              onUpdateSku(item.id, {
                                customQtyThreshold: Number.isFinite(val) && val >= 0 ? val : null,
                              });
                            }}
                            className="tw-input px-2.5 py-1 w-full text-right tabular-nums"
                          />
                        </td>
                        <td
                          className="text-right tabular-nums font-medium"
                          style={{ color: 'var(--brand)' }}
                        >
                          {rec ? formatCurrency(rec.totalFinancialLoss) : '$0.00'}
                        </td>
                        <td className="text-left">
                          {rec ? (
                            <span
                              className={`tw-badge ${
                                rec.status === 'Action Required'
                                  ? 'tw-badge-danger'
                                  : 'tw-badge-neutral'
                              }`}
                            >
                              {rec.status}
                            </span>
                          ) : (
                            <span className="tw-badge tw-badge-neutral">Pending</span>
                          )}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteSku(item.id)}
                            className="tw-btn tw-btn-secondary p-1.5"
                            aria-label={`Delete SKU ${item.sku}`}
                            title={`Delete ${item.sku}`}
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
      </section>
    </div>
  );
}
