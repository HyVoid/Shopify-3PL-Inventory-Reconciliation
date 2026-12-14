import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronDown, ChevronUp, Download, PlusCircle, Search } from 'lucide-react';
import type {
  GlobalConfig,
  ReconciledRow,
  ReconciliationStatus,
  ReconciliationSummary,
  UnmappedSkuRow,
} from '../types/workbook';
import {
  exportReconciliationCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatSignedNumber,
} from '../utils/io';

interface CalcEngineViewProps {
  config: GlobalConfig;
  rows: ReconciledRow[];
  unmapped: UnmappedSkuRow[];
  summary: ReconciliationSummary;
  highlightedSku: string | null;
  onClearHighlight: () => void;
  onAddUnmappedToMaster: (sku: string) => void;
}

type SortKey =
  | 'sku'
  | 'shopifyQty'
  | 'wmsVariance'
  | 'tplVariance'
  | 'wmsFinancialLoss'
  | 'tplFinancialLoss'
  | 'totalFinancialLoss';

export function CalcEngineView({
  config,
  rows,
  unmapped,
  summary,
  highlightedSku,
  onClearHighlight,
  onAddUnmappedToMaster,
}: CalcEngineViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReconciliationStatus>('All');
  const [sortKey, setSortKey] = useState<SortKey>('totalFinancialLoss');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showFormulas, setShowFormulas] = useState(false);

  const maxLoss = Math.max(1, ...rows.map((r) => r.totalFinancialLoss));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'sku' ? 'asc' : 'desc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...rows]
      .filter((row) => {
        if (statusFilter !== 'All' && row.status !== statusFilter) return false;
        if (!q) return true;
        return (
          row.sku.toLowerCase().includes(q) ||
          row.productName.toLowerCase().includes(q) ||
          row.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortKey === 'sku') return a.sku.localeCompare(b.sku) * mult;
        return (a[sortKey] - b[sortKey]) * mult;
      });
  }, [rows, searchQuery, statusFilter, sortKey, sortDir]);

  const handleExportClaimCsv = () => {
    const csv = exportReconciliationCsv(filteredAndSorted);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `reconciliation-report-${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="view-animate-in space-y-8">
      {/* Toolbar: Filter, Search, Formula Audit Reference, Export CSV */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex p-0.5"
            style={{
              backgroundColor: 'var(--brand-subtle)',
              borderRadius: 'var(--radius-sm)',
            }}
            role="group"
            aria-label="Filter Calc Engine rows by status"
          >
            {(
              [
                { key: 'All', label: `All (${summary.totalSkus})` },
                { key: 'Action Required', label: `Action Required (${summary.anomalyCount})` },
                { key: 'Within SLA', label: `Within SLA (${summary.withinSlaCount})` },
                { key: 'Aligned', label: `Aligned (${summary.alignedCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className="px-3 py-1.5 text-[12px] font-medium border-0 cursor-pointer transition-all"
                style={{
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: statusFilter === opt.key ? 'var(--surface)' : 'transparent',
                  color: statusFilter === opt.key ? 'var(--brand)' : 'var(--muted)',
                  boxShadow: statusFilter === opt.key ? 'var(--shadow-sm)' : 'none',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {highlightedSku && (
            <button
              type="button"
              onClick={onClearHighlight}
              className="tw-btn tw-btn-secondary text-[12px]"
            >
              Highlighted: {highlightedSku} ×
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--muted)' }}
            />
            <input
              type="search"
              aria-label="Search reconciled SKUs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter SKU or product..."
              className="pl-8 pr-3 py-1.5 text-[12.5px] rounded-[6px] border"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--brand)',
                width: '200px',
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFormulas((v) => !v)}
            aria-expanded={showFormulas}
            className="tw-btn tw-btn-secondary"
          >
            <span>Formula Reference</span>
            {showFormulas ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>

          <button type="button" onClick={handleExportClaimCsv} className="tw-btn tw-btn-primary">
            <Download size={14} aria-hidden="true" />
            <span>Export Report CSV</span>
          </button>
        </div>
      </div>

      {/* Expandable Formula Audit Block */}
      {showFormulas && (
        <div className="tw-insight-block px-5 py-4 text-[12.5px] space-y-2">
          <div
            className="text-[11px] font-semibold uppercase"
            style={{ color: 'var(--accent)', letterSpacing: 'var(--tracking-label)' }}
          >
            Workbook Formula Specification (Live Client-Side Calculation)
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3" style={{ color: 'var(--brand)' }}>
            <div>
              <strong>SKU Normalization:</strong> <code>TRIM(UPPER(Raw_SKU))</code> + multi-row{' '}
              <code>SUMIFS</code>
            </div>
            <div>
              <strong>WMS Variance:</strong> <code>ΔQ_wms = Q_sh − Q_wms</code>
            </div>
            <div>
              <strong>3PL Variance:</strong> <code>ΔQ_3pl = Q_sh − Q_3pl</code>
            </div>
            <div>
              <strong>Financial Loss:</strong> <code>max(0, ΔQ) × C_unit</code> (surplus = $0.00)
            </div>
            <div>
              <strong>Variance Rate:</strong> <code>|ΔQ| / Q_sh</code>
            </div>
            <div>
              <strong>Anomaly Trigger:</strong>{' '}
              <code>
                |ΔQ| &gt; {config.qtyWarningThreshold} units OR Rate &gt;{' '}
                {config.rateWarningThresholdPct}%
              </code>
            </div>
          </div>
        </div>
      )}

      {/* Main Reconciliation Matrix Table */}
      <div className="tw-table-card">
        <div className="overflow-x-auto">
          <table className="tw-table tw-table-compact">
            <thead>
              <tr>
                <th className="text-left">
                  <button
                    type="button"
                    onClick={() => toggleSort('sku')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    SKU
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">Cost</th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('shopifyQty')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    Shopify
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">WMS</th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('wmsVariance')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    ΔQ WMS
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">WMS %</th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('wmsFinancialLoss')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    WMS Loss
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">3PL</th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('tplVariance')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    ΔQ 3PL
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">3PL %</th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('tplFinancialLoss')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    3PL Loss
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalFinancialLoss')}
                    className="inline-flex items-center gap-1 bg-transparent border-0 p-0 uppercase font-semibold cursor-pointer"
                    style={{ color: 'inherit', letterSpacing: 'inherit', fontSize: 'inherit' }}
                  >
                    Total Loss
                    <ArrowUpDown size={11} aria-hidden="true" />
                  </button>
                </th>
                <th className="text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center" style={{ color: 'var(--muted)' }}>
                    No reconciled SKUs match the active filter.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row) => {
                  const isHighlighted = highlightedSku === row.sku;
                  const barPct = Math.min(100, (row.totalFinancialLoss / maxLoss) * 100);

                  return (
                    <tr
                      key={row.id}
                      className={row.isAnomaly ? 'tw-row-anomaly' : undefined}
                      style={
                        isHighlighted
                          ? { boxShadow: 'inset 3px 0 0 var(--accent)' }
                          : undefined
                      }
                    >
                      <td className="text-left min-w-[140px]">
                        <div className="font-semibold" style={{ color: 'var(--brand)' }}>
                          {row.sku}
                        </div>
                        <div
                          className="text-[11px] truncate max-w-[155px]"
                          style={{ color: 'var(--muted)' }}
                          title={row.productName}
                        >
                          {row.productName}
                        </div>
                      </td>
                      <td className="text-right tabular-nums" style={{ color: 'var(--muted)' }}>
                        {formatCurrency(row.unitCost)}
                      </td>
                      <td className="text-right tabular-nums font-medium" style={{ color: 'var(--brand)' }}>
                        {formatNumber(row.shopifyQty)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatNumber(row.wmsQty)}
                        {row.wmsRowCount > 1 && (
                          <span
                            className="block text-[10px]"
                            style={{ color: 'var(--accent)' }}
                            title={`Summed across ${row.wmsRowCount} WMS bin rows`}
                          >
                            {row.wmsRowCount} bins
                          </span>
                        )}
                      </td>
                      <td
                        className="text-right tabular-nums"
                        style={{
                          color: row.wmsBreached ? 'var(--danger)' : 'var(--body-text)',
                          fontWeight: row.wmsBreached ? 600 : 400,
                        }}
                      >
                        {formatSignedNumber(row.wmsVariance)}
                      </td>
                      <td
                        className="text-right tabular-nums"
                        style={{
                          color: row.wmsBreached ? 'var(--danger)' : 'var(--muted)',
                          fontWeight: row.wmsBreached ? 600 : 400,
                        }}
                      >
                        {formatPercent(row.wmsVarianceRate, 2)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatCurrency(row.wmsFinancialLoss)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatNumber(row.tplQty)}
                      </td>
                      <td
                        className="text-right tabular-nums"
                        style={{
                          color: row.tplBreached ? 'var(--danger)' : 'var(--body-text)',
                          fontWeight: row.tplBreached ? 600 : 400,
                        }}
                      >
                        {formatSignedNumber(row.tplVariance)}
                      </td>
                      <td
                        className="text-right tabular-nums"
                        style={{
                          color: row.tplBreached ? 'var(--danger)' : 'var(--muted)',
                          fontWeight: row.tplBreached ? 600 : 400,
                        }}
                      >
                        {formatPercent(row.tplVarianceRate, 2)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatCurrency(row.tplFinancialLoss)}
                      </td>
                      <td className="text-right tabular-nums min-w-[98px]">
                        <div className="font-semibold" style={{ color: 'var(--brand)' }}>
                          {formatCurrency(row.totalFinancialLoss)}
                        </div>
                        <div className="tw-databar-track" aria-hidden="true">
                          <div className="tw-databar-fill" style={{ width: `${barPct}%` }} />
                        </div>
                      </td>
                      <td className="text-left">
                        <span
                          className={`tw-badge ${
                            row.status === 'Action Required'
                              ? 'tw-badge-danger'
                              : 'tw-badge-neutral'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {/* Summary Totals Footer */}
            {filteredAndSorted.length > 0 && (
              <tfoot>
                <tr
                  style={{
                    backgroundColor: 'var(--brand-subtle)',
                    borderTop: '2px solid var(--brand-sep)',
                    fontWeight: 600,
                    color: 'var(--brand)',
                  }}
                >
                  <td className="py-3 px-3.5 text-left">
                    Totals ({filteredAndSorted.length} SKUs)
                  </td>
                  <td className="py-3 px-3.5 text-right">—</td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatNumber(filteredAndSorted.reduce((s, r) => s + r.shopifyQty, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatNumber(filteredAndSorted.reduce((s, r) => s + r.wmsQty, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatSignedNumber(filteredAndSorted.reduce((s, r) => s + r.wmsVariance, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatPercent(summary.wmsVarianceRate, 2)}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatCurrency(filteredAndSorted.reduce((s, r) => s + r.wmsFinancialLoss, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatNumber(filteredAndSorted.reduce((s, r) => s + r.tplQty, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatSignedNumber(filteredAndSorted.reduce((s, r) => s + r.tplVariance, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatPercent(summary.tplVarianceRate, 2)}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums">
                    {formatCurrency(filteredAndSorted.reduce((s, r) => s + r.tplFinancialLoss, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-right tabular-nums" style={{ color: 'var(--accent)' }}>
                    {formatCurrency(filteredAndSorted.reduce((s, r) => s + r.totalFinancialLoss, 0))}
                  </td>
                  <td className="py-3 px-3.5 text-left">—</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Unmapped SKUs Exception Table */}
      {unmapped.length > 0 && (
        <section aria-label="Unmapped SKUs detected in raw imports" className="space-y-3">
          <div>
            <h2
              className="font-heading text-[20px] font-semibold m-0"
              style={{ color: 'var(--danger)', letterSpacing: 'var(--tracking-heading)' }}
            >
              Unmapped SKUs Detected ({unmapped.length})
            </h2>
            <p className="m-0 text-[12px]" style={{ color: 'var(--muted)' }}>
              These SKUs appear in imported node sheets but have no cost record in Config Master.
              Add them to Config Master to include them in financial loss calculations.
            </p>
          </div>

          <div className="tw-table-card">
            <div className="overflow-x-auto">
              <table className="tw-table">
                <thead>
                  <tr>
                    <th className="text-left">Cleaned SKU</th>
                    <th className="text-left">Present In</th>
                    <th className="text-right">Shopify Qty</th>
                    <th className="text-right">WMS Qty</th>
                    <th className="text-right">3PL Qty</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {unmapped.map((item) => (
                    <tr key={item.cleanedSku} className="tw-row-anomaly">
                      <td className="text-left font-semibold" style={{ color: 'var(--danger)' }}>
                        {item.cleanedSku}
                      </td>
                      <td className="text-left">{item.sources.join(', ')}</td>
                      <td className="text-right tabular-nums">{formatNumber(item.shopifyQty)}</td>
                      <td className="text-right tabular-nums">{formatNumber(item.wmsQty)}</td>
                      <td className="text-right tabular-nums">{formatNumber(item.tplQty)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => onAddUnmappedToMaster(item.cleanedSku)}
                          className="tw-btn tw-btn-primary"
                        >
                          <PlusCircle size={13} aria-hidden="true" />
                          <span>Add to Config Master</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
