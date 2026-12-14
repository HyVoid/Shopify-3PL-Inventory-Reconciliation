import { Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import type { SheetId } from '../types/workbook';
import { formatTimestamp } from '../utils/io';

interface WorkspaceBarProps {
  activeSheet: SheetId;
  lastSavedAt: string;
  cutOffTime: string;
  onOpenCsvImport: () => void;
  onExportBackup: () => void;
  onOpenImportBackup: () => void;
  onOpenResetModal: () => void;
  statusBanner: { kind: 'ok' | 'danger'; message: string } | null;
  onDismissBanner: () => void;
}

const SHEET_HEADINGS: Record<SheetId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Executive Reconciliation Dashboard',
    subtitle:
      'Financial shrinkage exposure, node variance rates against contractual SLA, and high-risk SKUs requiring action.',
  },
  'config-master': {
    title: 'Config Master',
    subtitle:
      'Maintain standardized SKU master records, unit costs, cut-off snapshot metadata, and anomaly alert thresholds.',
  },
  'import-shopify': {
    title: 'Import Shopify',
    subtitle:
      'Raw frontend retail export staging. Blank spacer rows, trailing spaces, and inconsistent SKU casing are cleaned automatically.',
  },
  'import-wms': {
    title: 'Import WMS',
    subtitle:
      'Raw own-warehouse inventory export staging. Multiple bin rows for the same SKU are summed automatically during reconciliation.',
  },
  'import-3pl': {
    title: 'Import 3PL',
    subtitle:
      'Raw third-party logistics physical count staging. Supports messy facility exports and direct bulk CSV pasting.',
  },
  'calc-engine': {
    title: 'Calc Engine',
    subtitle:
      'Live multi-node formula engine computing TRIM/UPPER SKU alignment, node variances, financial losses, and SLA breach flags.',
  },
};

export function WorkspaceBar({
  activeSheet,
  lastSavedAt,
  cutOffTime,
  onOpenCsvImport,
  onExportBackup,
  onOpenImportBackup,
  onOpenResetModal,
  statusBanner,
  onDismissBanner,
}: WorkspaceBarProps) {
  const heading = SHEET_HEADINGS[activeSheet];

  return (
    <div className="mb-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1
            className="font-heading text-[28px] sm:text-[32px] font-semibold leading-tight m-0"
            style={{
              color: 'var(--brand)',
              letterSpacing: 'var(--tracking-display)',
              textWrap: 'balance',
            }}
          >
            {heading.title}
          </h1>
          <p className="mt-1.5 text-[13px] max-w-2xl m-0" style={{ color: 'var(--muted)' }}>
            {heading.subtitle}
          </p>
          <div
            className="mt-2.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-3 gap-y-0.5 text-[12px]"
            style={{ color: 'var(--muted)' }}
          >
            <span className="tabular-nums">
              Last saved:{' '}
              <strong style={{ color: 'var(--brand)', fontWeight: 500 }}>
                {formatTimestamp(lastSavedAt)}
              </strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="tabular-nums">
              Cut-off:{' '}
              <strong style={{ color: 'var(--brand)', fontWeight: 500 }}>
                {cutOffTime || 'Not set'}
              </strong>
            </span>
          </div>
        </div>

        {/* Data Management Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCsvImport}
            className="tw-btn tw-btn-primary"
          >
            <FileSpreadsheet size={14} aria-hidden="true" />
            <span>Bulk CSV Import</span>
          </button>
          <button
            type="button"
            onClick={onExportBackup}
            className="tw-btn tw-btn-secondary"
          >
            <Download size={14} aria-hidden="true" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={onOpenImportBackup}
            className="tw-btn tw-btn-secondary"
          >
            <Upload size={14} aria-hidden="true" />
            <span>Import Backup</span>
          </button>
          <button
            type="button"
            onClick={onOpenResetModal}
            className="tw-btn tw-btn-secondary"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Data</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-4 px-4 py-2.5 text-[12.5px]"
          style={{
            backgroundColor:
              statusBanner.kind === 'danger' ? 'var(--danger-soft)' : 'var(--ok-soft)',
            color: statusBanner.kind === 'danger' ? 'var(--danger)' : 'var(--brand)',
            borderLeft: `3px solid ${
              statusBanner.kind === 'danger' ? 'var(--danger)' : 'var(--ok)'
            }`,
            borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
          }}
        >
          <span>{statusBanner.message}</span>
          <button
            type="button"
            onClick={onDismissBanner}
            className="bg-transparent border-0 text-[12px] font-medium cursor-pointer underline"
            style={{ color: 'inherit' }}
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
