import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { GlobalConfig, ReconciledRow, ReconciliationSummary, SheetId } from '../types/workbook';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatSignedNumber,
  formatWholeCurrency,
} from '../utils/io';

interface DashboardViewProps {
  config: GlobalConfig;
  rows: ReconciledRow[];
  summary: ReconciliationSummary;
  onInspectSku: (sku: string) => void;
  onNavigateSheet: (sheet: SheetId) => void;
}

export function DashboardView({
  config,
  rows,
  summary,
  onInspectSku,
  onNavigateSheet,
}: DashboardViewProps) {
  const [tableScope, setTableScope] = useState<'anomalies' | 'all'>('anomalies');
  const [hoveredNode, setHoveredNode] = useState<'tpl' | 'wms' | null>(null);

  const displayedRows = (
    tableScope === 'anomalies' ? rows.filter((r) => r.isAnomaly) : rows
  ).sort((a, b) => b.totalFinancialLoss - a.totalFinancialLoss);

  const maxRowLoss = Math.max(
    1,
    ...rows.map((r) => r.totalFinancialLoss)
  );
  const maxTopLoss = Math.max(
    1,
    ...summary.topLossSkus.map((r) => r.totalFinancialLoss)
  );

  // Donut chart geometry
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const tplStroke = summary.totalFinancialLoss > 0 ? circumference * summary.tplLossShare : 0;
  const wmsStroke = summary.totalFinancialLoss > 0 ? circumference * summary.wmsLossShare : 0;

  const dominantNode =
    summary.totalTplLoss >= summary.totalWmsLoss ? 'Third-Party Logistics (3PL)' : 'Own Warehouse (WMS)';
  const dominantShare =
    summary.totalTplLoss >= summary.totalWmsLoss ? summary.tplLossShare : summary.wmsLossShare;

  return (
    <div className="view-animate-in space-y-10">
      {/* KPI Row — 4 Core Executive Metrics */}
      <section aria-label="Key reconciliation metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* KPI 1: Total Financial Shrinkage Loss */}
          <article className="tw-card tw-card-hoverable p-5 flex flex-col justify-between">
            <div
              className="text-[11px] font-semibold uppercase"
              style={{ color: 'var(--muted)', letterSpacing: 'var(--tracking-label)' }}
            >
              Total Shrinkage Loss
            </div>
            <div
              className="font-heading tabular-nums text-[36px] font-semibold leading-none mt-3"
              style={{
                color: summary.totalFinancialLoss > 0 ? 'var(--accent)' : 'var(--brand)',
                letterSpacing: 'var(--tracking-display)',
              }}
              data-testid="kpi-total-loss"
            >
              {formatCurrency(summary.totalFinancialLoss)}
            </div>
            <div className="mt-3 text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
              3PL {formatWholeCurrency(summary.totalTplLoss)} · WMS {formatWholeCurrency(summary.totalWmsLoss)}
            </div>
          </article>

          {/* KPI 2: Total Variance Units */}
          <article className="tw-card tw-card-hoverable p-5 flex flex-col justify-between">
            <div
              className="text-[11px] font-semibold uppercase"
              style={{ color: 'var(--muted)', letterSpacing: 'var(--tracking-label)' }}
            >
              Total Shrinkage Units
            </div>
            <div
              className="font-heading tabular-nums text-[36px] font-semibold leading-none mt-3"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-display)' }}
              data-testid="kpi-total-units"
            >
              {formatNumber(summary.totalVarianceUnits)}
            </div>
            <div className="mt-3 text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
              3PL {formatNumber(summary.totalTplShrinkageUnits)} · WMS {formatNumber(summary.totalWmsShrinkageUnits)} of {formatNumber(summary.totalShopifyUnits)} Shopify units
            </div>
          </article>

          {/* KPI 3: 3PL Variance Rate vs SLA */}
          <article
            className="tw-card tw-card-hoverable p-5 flex flex-col justify-between"
            style={
              summary.tplSlaBreached
                ? { backgroundColor: 'var(--surface)' }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--muted)', letterSpacing: 'var(--tracking-label)' }}
              >
                3PL Shrinkage Rate
              </span>
              {summary.tplSlaBreached && (
                <span className="tw-badge tw-badge-danger">Exceeds SLA</span>
              )}
            </div>
            <div
              className="font-heading tabular-nums text-[36px] font-semibold leading-none mt-3"
              style={{
                color: summary.tplSlaBreached ? 'var(--danger)' : 'var(--brand)',
                letterSpacing: 'var(--tracking-display)',
              }}
              data-testid="kpi-tpl-rate"
            >
              {formatPercent(summary.tplVarianceRate, 2)}
            </div>
            <div
              className="mt-3 text-[12px] tabular-nums"
              style={{
                color: summary.tplSlaBreached ? 'var(--danger)' : 'var(--muted)',
                fontWeight: summary.tplSlaBreached ? 500 : 400,
              }}
            >
              {summary.tplSlaBreached
                ? `Above ${config.slaAllowancePct.toFixed(2)}% SLA · Est. claim ${formatCurrency(summary.tplClaimableLoss)}`
                : `Within ${config.slaAllowancePct.toFixed(2)}% contractual SLA allowance`}
            </div>
          </article>

          {/* KPI 4: Own Warehouse (WMS) Variance Rate */}
          <article className="tw-card tw-card-hoverable p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold uppercase"
                style={{ color: 'var(--muted)', letterSpacing: 'var(--tracking-label)' }}
              >
                Own Warehouse (WMS) Rate
              </span>
              {summary.wmsRateBreached && (
                <span className="tw-badge tw-badge-danger">Action Required</span>
              )}
            </div>
            <div
              className="font-heading tabular-nums text-[36px] font-semibold leading-none mt-3"
              style={{
                color: summary.wmsRateBreached ? 'var(--danger)' : 'var(--brand)',
                letterSpacing: 'var(--tracking-display)',
              }}
              data-testid="kpi-wms-rate"
            >
              {formatPercent(summary.wmsVarianceRate, 2)}
            </div>
            <div
              className="mt-3 text-[12px] tabular-nums"
              style={{
                color: summary.wmsRateBreached ? 'var(--danger)' : 'var(--muted)',
                fontWeight: summary.wmsRateBreached ? 500 : 400,
              }}
            >
              {summary.anomalyCount} of {summary.totalSkus} SKUs breaching threshold (&gt;{config.qtyWarningThreshold} units or &gt;{config.rateWarningThresholdPct}%)
            </div>
          </article>
        </div>
      </section>

      {/* Actionable Executive Insight Block */}
      <section aria-label="Executive reconciliation insight">
        <div className="tw-insight-block px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div
              className="text-[11px] font-semibold uppercase"
              style={{ color: 'var(--accent)', letterSpacing: 'var(--tracking-label)' }}
            >
              Executive Action Summary
            </div>
            {summary.totalFinancialLoss > 0 ? (
              <p className="m-0 text-[13.5px] leading-relaxed" style={{ color: 'var(--brand)' }}>
                <strong>{dominantNode}</strong> drives{' '}
                <strong className="tabular-nums">{formatPercent(dominantShare, 1)}</strong> of total
                reconciled shrinkage (
                <strong className="tabular-nums">{formatCurrency(summary.totalFinancialLoss)}</strong>
                ).
                {summary.tplSlaBreached && (
                  <>
                    {' '}
                    3PL shrinkage at{' '}
                    <strong className="tabular-nums">
                      {formatPercent(summary.tplVarianceRate, 2)}
                    </strong>{' '}
                    breaches the{' '}
                    <strong className="tabular-nums">{config.slaAllowancePct.toFixed(2)}%</strong>{' '}
                    contractual SLA — initiate a formal claim package for{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(summary.tplClaimableLoss)}
                    </strong>{' '}
                    above allowance.
                  </>
                )}
                {summary.highestLossSku && (
                  <>
                    {' '}
                    Top single-SKU exposure is{' '}
                    <strong>
                      {summary.highestLossSku.sku} ({summary.highestLossSku.productName})
                    </strong>{' '}
                    at{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(summary.highestLossSku.totalFinancialLoss)}
                    </strong>
                    .
                  </>
                )}
                {summary.unmappedCount > 0 && (
                  <>
                    {' '}
                    {summary.unmappedCount} unmapped SKU
                    {summary.unmappedCount > 1 ? 's' : ''} detected in raw exports.
                  </>
                )}
              </p>
            ) : (
              <p className="m-0 text-[13.5px]" style={{ color: 'var(--brand)' }}>
                All {summary.totalSkus} catalog SKUs are reconciled across Shopify, Own Warehouse
                (WMS), and 3PL with zero financial shrinkage exposure.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateSheet('calc-engine')}
            className="tw-btn tw-btn-secondary shrink-0 self-start sm:self-center"
          >
            <span>Open Calc Engine</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Primary Table + Supporting Charts Zone */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12" aria-label="Shrinkage distribution and watchlist">
        {/* Left: Primary High-Risk SKU Watchlist Table (7/12) */}
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="font-heading text-[20px] font-semibold m-0"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
              >
                Anomaly &amp; Shrinkage Watchlist
              </h2>
              <p className="m-0 text-[12px]" style={{ color: 'var(--muted)' }}>
                Click any SKU status badge to inspect full node formulas in Calc Engine.
              </p>
            </div>
            <div
              className="inline-flex p-0.5"
              style={{
                backgroundColor: 'var(--brand-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              role="group"
              aria-label="Filter watchlist scope"
            >
              <button
                type="button"
                onClick={() => setTableScope('anomalies')}
                className="px-3 py-1.5 text-[12px] font-medium border-0 cursor-pointer transition-all"
                style={{
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor:
                    tableScope === 'anomalies' ? 'var(--surface)' : 'transparent',
                  color: tableScope === 'anomalies' ? 'var(--brand)' : 'var(--muted)',
                  boxShadow: tableScope === 'anomalies' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                Action Required ({summary.anomalyCount})
              </button>
              <button
                type="button"
                onClick={() => setTableScope('all')}
                className="px-3 py-1.5 text-[12px] font-medium border-0 cursor-pointer transition-all"
                style={{
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: tableScope === 'all' ? 'var(--surface)' : 'transparent',
                  color: tableScope === 'all' ? 'var(--brand)' : 'var(--muted)',
                  boxShadow: tableScope === 'all' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                All SKUs ({summary.totalSkus})
              </button>
            </div>
          </div>

          <div className="tw-table-card">
            <div className="overflow-x-auto">
              <table className="tw-table">
                <thead>
                  <tr>
                    <th className="text-left">SKU &amp; Product</th>
                    <th className="text-right">WMS Var.</th>
                    <th className="text-right">3PL Var.</th>
                    <th className="text-right">Financial Loss</th>
                    <th className="text-left">Node</th>
                    <th className="text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center" style={{ color: 'var(--muted)' }}>
                        No SKUs currently breach the configured variance thresholds (&gt;
                        {config.qtyWarningThreshold} units or &gt;{config.rateWarningThresholdPct}%).
                      </td>
                    </tr>
                  ) : (
                    displayedRows.map((row) => {
                      const barPct = Math.min(100, (row.totalFinancialLoss / maxRowLoss) * 100);
                      return (
                        <tr
                          key={row.id}
                          className={row.isAnomaly ? 'tw-row-anomaly' : undefined}
                        >
                          <td className="text-left">
                            <div className="font-semibold" style={{ color: 'var(--brand)' }}>
                              {row.sku}
                            </div>
                            <div
                              className="text-[11.5px] truncate max-w-[230px]"
                              style={{ color: 'var(--muted)' }}
                              title={row.productName}
                            >
                              {row.productName}
                            </div>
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
                              color: row.tplBreached ? 'var(--danger)' : 'var(--body-text)',
                              fontWeight: row.tplBreached ? 600 : 400,
                            }}
                          >
                            {formatSignedNumber(row.tplVariance)}
                          </td>
                          <td className="text-right tabular-nums min-w-[126px]">
                            <div
                              className="font-semibold"
                              style={{
                                color:
                                  row.totalFinancialLoss > 0 ? 'var(--brand)' : 'var(--muted)',
                              }}
                            >
                              {formatCurrency(row.totalFinancialLoss)}
                            </div>
                            <div className="tw-databar-track" aria-hidden="true">
                              <div
                                className="tw-databar-fill"
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </td>
                          <td className="text-left" style={{ color: 'var(--brand)' }}>
                            {row.primaryRiskNode}
                          </td>
                          <td className="text-left">
                            <button
                              type="button"
                              onClick={() => onInspectSku(row.sku)}
                              className={`tw-badge tw-interactive-cell border-0 ${
                                row.status === 'Action Required'
                                  ? 'tw-badge-danger'
                                  : 'tw-badge-neutral'
                              }`}
                              aria-label={`Inspect ${row.sku} (${row.status}) in Calc Engine`}
                            >
                              {row.status}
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

        {/* Right: Supporting Charts Column (5/12) */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Chart 1: Financial Loss Share Donut (3PL vs. Own Warehouse WMS) */}
          <div className="tw-card p-5">
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2
                className="font-heading text-[18px] font-semibold m-0"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
              >
                Loss Share by Node
              </h2>
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                3PL vs. Own Warehouse
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative shrink-0" style={{ width: '152px', height: '152px' }}>
                <svg
                  viewBox="0 0 152 152"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Financial loss share: 3PL ${formatPercent(summary.tplLossShare, 1)}, Own Warehouse WMS ${formatPercent(summary.wmsLossShare, 1)}`}
                >
                  <circle
                    cx="76"
                    cy="76"
                    r={radius}
                    fill="none"
                    stroke="var(--brand-track)"
                    strokeWidth="18"
                  />
                  {summary.totalFinancialLoss > 0 && (
                    <>
                      <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth={hoveredNode === 'tpl' ? '21' : '18'}
                        strokeDasharray={`${tplStroke} ${circumference}`}
                        strokeDashoffset={0}
                        style={{ transition: 'stroke-width 150ms ease, stroke-dasharray 250ms ease' }}
                      />
                      <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="var(--brand)"
                        strokeWidth={hoveredNode === 'wms' ? '21' : '18'}
                        strokeDasharray={`${wmsStroke} ${circumference}`}
                        strokeDashoffset={-tplStroke}
                        style={{ transition: 'stroke-width 150ms ease, stroke-dasharray 250ms ease' }}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-[10.5px] uppercase font-semibold" style={{ color: 'var(--muted)', letterSpacing: 'var(--tracking-label)' }}>
                    {hoveredNode === 'tpl' ? '3PL Loss' : hoveredNode === 'wms' ? 'WMS Loss' : 'Total Loss'}
                  </span>
                  <span
                    className="font-heading tabular-nums text-[20px] font-semibold mt-0.5"
                    style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-display)' }}
                  >
                    {hoveredNode === 'tpl'
                      ? formatWholeCurrency(summary.totalTplLoss)
                      : hoveredNode === 'wms'
                        ? formatWholeCurrency(summary.totalWmsLoss)
                        : formatWholeCurrency(summary.totalFinancialLoss)}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-3">
                <button
                  type="button"
                  onMouseEnter={() => setHoveredNode('tpl')}
                  onMouseLeave={() => setHoveredNode(null)}
                  onFocus={() => setHoveredNode('tpl')}
                  onBlur={() => setHoveredNode(null)}
                  onClick={() => onNavigateSheet('import-3pl')}
                  className="w-full text-left bg-transparent border-0 p-2 rounded-[6px] cursor-pointer transition-colors"
                  style={{
                    backgroundColor: hoveredNode === 'tpl' ? 'var(--brand-subtle)' : 'transparent',
                  }}
                >
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2 font-medium" style={{ color: 'var(--brand)' }}>
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                      3PL Facility
                    </span>
                    <span className="tabular-nums font-semibold" style={{ color: 'var(--accent)' }}>
                      {formatPercent(summary.tplLossShare, 1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
                    <span>{formatNumber(summary.totalTplShrinkageUnits)} shrinkage units</span>
                    <span>{formatCurrency(summary.totalTplLoss)}</span>
                  </div>
                </button>

                <div style={{ borderBottom: '1px solid var(--border)' }} />

                <button
                  type="button"
                  onMouseEnter={() => setHoveredNode('wms')}
                  onMouseLeave={() => setHoveredNode(null)}
                  onFocus={() => setHoveredNode('wms')}
                  onBlur={() => setHoveredNode(null)}
                  onClick={() => onNavigateSheet('import-wms')}
                  className="w-full text-left bg-transparent border-0 p-2 rounded-[6px] cursor-pointer transition-colors"
                  style={{
                    backgroundColor: hoveredNode === 'wms' ? 'var(--brand-subtle)' : 'transparent',
                  }}
                >
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2 font-medium" style={{ color: 'var(--brand)' }}>
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: 'var(--brand)' }}
                      />
                      Own Warehouse (WMS)
                    </span>
                    <span className="tabular-nums font-semibold" style={{ color: 'var(--brand)' }}>
                      {formatPercent(summary.wmsLossShare, 1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
                    <span>{formatNumber(summary.totalWmsShrinkageUnits)} shrinkage units</span>
                    <span>{formatCurrency(summary.totalWmsLoss)}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Chart 2: Top 10 Shrinkage Loss SKUs Bar Chart */}
          <div className="tw-card p-5">
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2
                className="font-heading text-[18px] font-semibold m-0"
                style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
              >
                Top 10 Shrinkage Loss SKUs
              </h2>
              <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                Ranked by USD exposure
              </span>
            </div>

            {summary.topLossSkus.length === 0 ? (
              <div className="py-8 text-center text-[12.5px]" style={{ color: 'var(--muted)' }}>
                No shrinkage loss recorded across SKUs.
              </div>
            ) : (
              <div className="space-y-2.5">
                {summary.topLossSkus.map((item, idx) => {
                  const widthPct = Math.max(2, (item.totalFinancialLoss / maxTopLoss) * 100);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onInspectSku(item.sku)}
                      className="w-full text-left bg-transparent border-0 p-1.5 -mx-1.5 rounded-[6px] cursor-pointer transition-colors hover:bg-[var(--brand-subtle)]"
                      aria-label={`Rank ${idx + 1}: ${item.sku} ${item.productName}, loss ${formatCurrency(item.totalFinancialLoss)}`}
                    >
                      <div className="flex items-baseline justify-between gap-2 text-[12px]">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span
                            className="tabular-nums text-[11px] w-4 shrink-0"
                            style={{ color: 'var(--muted)' }}
                          >
                            {idx + 1}.
                          </span>
                          <span className="font-semibold shrink-0" style={{ color: 'var(--brand)' }}>
                            {item.sku}
                          </span>
                          <span
                            className="truncate text-[11.5px]"
                            style={{ color: 'var(--muted)' }}
                          >
                            {item.productName}
                          </span>
                        </div>
                        <span
                          className="tabular-nums font-semibold shrink-0"
                          style={{ color: 'var(--brand)' }}
                        >
                          {formatCurrency(item.totalFinancialLoss)}
                        </span>
                      </div>
                      <div className="tw-databar-track" style={{ height: '6px' }}>
                        <div
                          className="tw-databar-fill"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: item.isAnomaly ? 'var(--accent)' : 'var(--brand)',
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
