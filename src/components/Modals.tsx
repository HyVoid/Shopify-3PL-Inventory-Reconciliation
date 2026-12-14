import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, X } from 'lucide-react';
import type { BulkCsvTarget, RawImportRow, SkuMasterItem, WorkbookData } from '../types/workbook';
import { formatTimestamp, parseBulkCsvForSheet, validateAndParseBackup } from '../utils/io';

const SAMPLE_CSV_BY_TARGET: Record<BulkCsvTarget, string> = {
  config: [
    'SKU,Product Name,Unit Cost,Category,Custom Qty Threshold',
    'TW-OUT-101,Merino Wool Overcoat — Charcoal,148.00,Outerwear,',
    'TW-SHU-401,Goodyear Welted Chelsea Boot — Espresso,162.00,Footwear,3',
    'TW-NEW-901,Heavy Canvas Weekender Tote,74.50,Leather Goods,5',
  ].join('\n'),
  shopify: [
    ',,,',
    'Shopify Inventory Snapshot Export,,,',
    'Variant SKU,Available,Location,Notes',
    '  tw-out-101 ,420,Online Store,Weekly cut-off',
    'TW-OUT-104,610,Online Store,Weekly cut-off',
    'TW-KNT-202,380,Online Store,Weekly cut-off',
  ].join('\n'),
  wms: [
    'Raw SKU,On Hand,Bin,Last Count Date',
    'TW-OUT-101,419,WH-East A1,2026-12-13',
    'tw-out-104 ,604,WH-East A4,2026-12-13',
    'TW-KNT-202,379,WH-East B2,2026-12-13',
  ].join('\n'),
  tpl: [
    ',,,',
    '3PL Physical Inventory Count,,,',
    'SKU,Physical Qty,Facility,Notes',
    'TW-OUT-101,412,3PL-NJ Hub,8 units short',
    'TW-OUT-104,608,3PL-NJ Hub,Recounted',
    'TW-KNT-202,372,3PL-NJ Hub,8 units missing',
  ].join('\n'),
};

interface ModalFrameProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalFrame({ title, subtitle, onClose, children }: ModalFrameProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl p-6 view-animate-in max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2
              id="modal-heading"
              className="font-heading text-[24px] font-semibold leading-tight m-0"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-heading)' }}
            >
              {title}
            </h2>
            <p className="mt-1 mb-0 text-[12.5px]" style={{ color: 'var(--muted)' }}>
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tw-btn tw-btn-secondary p-1.5"
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── 1. Bulk CSV Import Modal ─────────────────────────────────────────────── */

interface BulkCsvImportModalProps {
  defaultTarget: BulkCsvTarget;
  onClose: () => void;
  onImportConfig: (items: SkuMasterItem[], mode: 'replace' | 'append') => void;
  onImportNode: (
    node: 'shopify' | 'wms' | 'tpl',
    rows: RawImportRow[],
    mode: 'replace' | 'append'
  ) => void;
}

export function BulkCsvImportModal({
  defaultTarget,
  onClose,
  onImportConfig,
  onImportNode,
}: BulkCsvImportModalProps) {
  const [target, setTarget] = useState<BulkCsvTarget>(defaultTarget);
  const [mode, setMode] = useState<'replace' | 'append'>('replace');
  const [csvText, setCsvText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preview = csvText.trim() ? parseBulkCsvForSheet(target, csvText) : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      setError('Failed to read the selected CSV file.');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    const parsed = parseBulkCsvForSheet(target, csvText);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (parsed.target === 'config') {
      onImportConfig(parsed.items, mode);
    } else {
      onImportNode(parsed.target, parsed.rows, mode);
    }
    onClose();
  };

  return (
    <ModalFrame
      title="Bulk CSV Import"
      subtitle="Upload a raw CSV export or paste rows directly. Up to 30 leading blank or metadata lines are skipped automatically."
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="csv-target-sheet"
              className="text-[11px] font-semibold uppercase"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
            >
              Target Sheet
            </label>
            <select
              id="csv-target-sheet"
              value={target}
              onChange={(e) => {
                setTarget(e.target.value as BulkCsvTarget);
                setError(null);
              }}
              className="tw-input px-3 py-2 w-full"
            >
              <option value="shopify">Import Shopify (Raw Export)</option>
              <option value="wms">Import WMS (Own Warehouse)</option>
              <option value="tpl">Import 3PL (Physical Count)</option>
              <option value="config">Config Master (SKU Cost Matrix)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="csv-import-mode"
              className="text-[11px] font-semibold uppercase"
              style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
            >
              Import Mode
            </label>
            <select
              id="csv-import-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'replace' | 'append')}
              className="tw-input px-3 py-2 w-full"
            >
              <option value="replace">Replace existing rows in target sheet</option>
              <option value="append">Append to existing rows in target sheet</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={handleFileChange}
              className="sr-only"
              id="csv-file-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tw-btn tw-btn-secondary"
            >
              <FileUp size={14} aria-hidden="true" />
              <span>Choose CSV File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCsvText(SAMPLE_CSV_BY_TARGET[target]);
                setError(null);
              }}
              className="tw-btn tw-btn-secondary"
            >
              Load Sample CSV
            </button>
          </div>
          <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
            {target === 'config'
              ? 'Columns: SKU, Product Name, Unit Cost, Category'
              : 'Columns: SKU, Quantity, Location, Notes'}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="csv-paste-area"
            className="text-[11px] font-semibold uppercase"
            style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
          >
            CSV Data
          </label>
          <textarea
            id="csv-paste-area"
            rows={7}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setError(null);
            }}
            placeholder="Paste raw CSV text here..."
            className="tw-input p-3 w-full font-mono text-[12px] leading-relaxed"
          />
        </div>

        {/* Live Validation / Preview */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 text-[12.5px]"
            style={{
              backgroundColor: 'var(--danger-soft)',
              color: 'var(--danger)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {preview && !preview.ok && !error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 text-[12.5px]"
            style={{
              backgroundColor: 'var(--danger-soft)',
              color: 'var(--danger)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{preview.error}</span>
          </div>
        )}

        {preview && preview.ok && (
          <div className="tw-insight-block px-4 py-3 text-[12.5px] space-y-1">
            <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--brand)' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} aria-hidden="true" />
              <span>
                Ready to import{' '}
                {preview.target === 'config' ? preview.items.length : preview.rows.length} rows
                {preview.skippedRows > 0
                  ? ` (${preview.skippedRows} leading/blank rows skipped)`
                  : ''}
                .
              </span>
            </div>
            {preview.warnings.length > 0 && (
              <ul className="m-0 pl-5 text-[12px]" style={{ color: 'var(--danger)' }}>
                {preview.warnings.slice(0, 3).map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="tw-btn tw-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={!csvText.trim() || (preview !== null && !preview.ok)}
            className="tw-btn tw-btn-primary disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Import Into Sheet
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

/* ── 2. Import Backup Modal ───────────────────────────────────────────────── */

interface ImportBackupModalProps {
  onClose: () => void;
  onRestore: (data: WorkbookData) => void;
}

export function ImportBackupModal({ onClose, onRestore }: ImportBackupModalProps) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = jsonText.trim() ? validateAndParseBackup(jsonText) : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setJsonText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      setError('Unable to read backup file.');
    };
    reader.readAsText(file);
  };

  const handleRestore = () => {
    const res = validateAndParseBackup(jsonText);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onRestore(res.data);
    onClose();
  };

  return (
    <ModalFrame
      title="Import Backup"
      subtitle="Restore a complete workbook backup (.json). Schema structure and numeric thresholds are validated before restoring."
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tw-btn tw-btn-secondary"
          >
            <FileUp size={14} aria-hidden="true" />
            <span>Select Backup JSON File</span>
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="backup-json-input"
            className="text-[11px] font-semibold uppercase"
            style={{ color: 'var(--brand)', letterSpacing: 'var(--tracking-label)' }}
          >
            Backup JSON Content
          </label>
          <textarea
            id="backup-json-input"
            rows={7}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              setError(null);
            }}
            placeholder="Select a backup file above or paste exported JSON here..."
            className="tw-input p-3 w-full font-mono text-[12px]"
          />
        </div>

        {(error || (parsed && !parsed.ok)) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 text-[12.5px]"
            style={{
              backgroundColor: 'var(--danger-soft)',
              color: 'var(--danger)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error || (parsed && !parsed.ok ? parsed.error : '')}</span>
          </div>
        )}

        {parsed && parsed.ok && (
          <div className="tw-insight-block px-4 py-3 text-[12.5px] space-y-1">
            <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--brand)' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} aria-hidden="true" />
              <span>Backup validated successfully.</span>
            </div>
            <div className="tabular-nums" style={{ color: 'var(--muted)' }}>
              {parsed.data.skuMaster.length} master SKUs · {parsed.data.importShopify.length} Shopify
              rows · {parsed.data.importWms.length} WMS rows · {parsed.data.import3pl.length} 3PL rows
              {parsed.exportedAt ? ` · Exported ${formatTimestamp(parsed.exportedAt)}` : ''}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="tw-btn tw-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRestore}
            disabled={!parsed || !parsed.ok}
            className="tw-btn tw-btn-primary disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Restore Workbook
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

/* ── 3. Reset Data Confirmation Modal ─────────────────────────────────────── */

interface ResetDataModalProps {
  onClose: () => void;
  onConfirmReset: () => void;
}

export function ResetDataModal({ onClose, onConfirmReset }: ResetDataModalProps) {
  return (
    <ModalFrame
      title="Reset Workbook Data"
      subtitle="Confirm restoration of the initial multi-node workbook dataset."
      onClose={onClose}
    >
      <div className="space-y-5">
        <div
          className="p-4 text-[13px] leading-relaxed"
          style={{
            backgroundColor: 'var(--danger-soft)',
            color: 'var(--brand)',
            borderLeft: '3px solid var(--danger)',
            borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
          }}
        >
          This action replaces all current SKU master records, threshold rules, and imported
          Shopify, WMS, and 3PL staging rows in browser storage with the initial sample dataset.
          Export a backup first if you want to preserve your current changes.
        </div>

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="tw-btn tw-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmReset();
              onClose();
            }}
            className="tw-btn tw-btn-danger"
          >
            Confirm Reset
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
