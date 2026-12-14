import type { SheetId } from '../types/workbook';

export interface SheetTabDef {
  id: SheetId;
  label: string;
  shortLabel: string;
}

export const SHEET_TABS: SheetTabDef[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard' },
  { id: 'config-master', label: 'Config Master', shortLabel: 'Config' },
  { id: 'import-shopify', label: 'Import Shopify', shortLabel: 'Shopify' },
  { id: 'import-wms', label: 'Import WMS', shortLabel: 'WMS' },
  { id: 'import-3pl', label: 'Import 3PL', shortLabel: '3PL' },
  { id: 'calc-engine', label: 'Calc Engine', shortLabel: 'Calc Engine' },
];

interface TopNavProps {
  activeSheet: SheetId;
  onSelectSheet: (sheet: SheetId) => void;
  anomalyCount: number;
}

export function TopNav({ activeSheet, onSelectSheet, anomalyCount }: TopNavProps) {
  return (
    <header
      className="sticky top-0 z-30 w-full md:h-[56px]"
      style={{
        backgroundColor: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        boxShadow: 'var(--shadow-nav)',
      }}
    >
      <div
        className="mx-auto flex flex-col md:flex-row md:h-full md:items-center md:justify-between md:gap-6 px-4 sm:px-6 lg:px-10"
        style={{ maxWidth: '1400px' }}
      >
        {/* Left: Fixed Brand Name + One-Line Product Description */}
        <div className="flex min-w-0 items-baseline justify-between md:justify-start gap-3 shrink-0 h-[44px] md:h-auto items-center">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectSheet('dashboard');
            }}
            className="font-heading text-[19px] font-semibold whitespace-nowrap shrink-0 no-underline"
            style={{
              color: 'var(--brand)',
              letterSpacing: 'var(--tracking-heading)',
            }}
          >
            Theseus Workshop
          </a>
          <span
            aria-hidden="true"
            className="hidden md:inline-block"
            style={{ color: 'var(--border)' }}
          >
            |
          </span>
          <span
            className="hidden md:inline-block text-[12px] whitespace-nowrap truncate"
            style={{ color: 'var(--muted)' }}
          >
            Multi-Node Inventory Reconciliation
          </span>
          <span
            className="md:hidden text-[11px] whitespace-nowrap truncate"
            style={{ color: 'var(--muted)' }}
          >
            Inventory Reconciliation
          </span>
        </div>

        {/* Right: Workbook Sheet Tabs */}
        <nav
          aria-label="Workbook sheets"
          role="tablist"
          className="flex h-[38px] md:h-full items-stretch justify-between md:justify-end gap-0.5 sm:gap-1 overflow-x-auto border-t md:border-t-0"
          style={{ borderColor: 'var(--border)' }}
        >
          {SHEET_TABS.map((tab) => {
            const isActive = activeSheet === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectSheet(tab.id)}
                className="tw-tab relative flex items-center gap-1 px-2 sm:px-3 text-[12px] sm:text-[12.5px] whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 transition-colors"
                style={{
                  color: isActive ? 'var(--brand)' : 'var(--brand-inactive)',
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.id === 'calc-engine' && anomalyCount > 0 && (
                  <span
                    className="tabular-nums text-[10px] font-semibold px-1.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--danger-pill-bg)',
                      color: 'var(--danger)',
                    }}
                    aria-label={`${anomalyCount} anomalies requiring action`}
                  >
                    {anomalyCount}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-1.5 right-1.5 h-[3px] rounded-t-sm"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
