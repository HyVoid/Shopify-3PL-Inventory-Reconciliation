import { useState } from 'react';
import { CalcEngineView } from './components/CalcEngineView';
import { ConfigMasterView } from './components/ConfigMasterView';
import { DashboardView } from './components/DashboardView';
import { ImportSheetView } from './components/ImportSheetView';
import { BulkCsvImportModal, ImportBackupModal, ResetDataModal } from './components/Modals';
import { TopNav } from './components/TopNav';
import { WorkspaceBar } from './components/WorkspaceBar';
import { useWorkbookState } from './hooks/useWorkbookState';
import type { BulkCsvTarget, SheetId } from './types/workbook';
import { serializeBackup } from './utils/io';

function defaultCsvTargetForSheet(sheet: SheetId): BulkCsvTarget {
  if (sheet === 'config-master') return 'config';
  if (sheet === 'import-wms') return 'wms';
  if (sheet === 'import-3pl') return 'tpl';
  return 'shopify';
}

export default function App() {
  const {
    workbook,
    reconciliation,
    lastSavedAt,
    activeSheet,
    setActiveSheet,
    highlightedSku,
    setHighlightedSku,
    inspectSkuInCalcEngine,
    updateConfig,
    updateSkuItem,
    addSkuItem,
    deleteSkuItem,
    replaceSkuMaster,
    updateImportRow,
    addImportRow,
    deleteImportRow,
    removeBlankImportRows,
    bulkImportRows,
    restoreWorkbook,
    resetWorkbook,
  } = useWorkbookState();

  const [csvModalTarget, setCsvModalTarget] = useState<BulkCsvTarget | null>(null);
  const [showImportBackup, setShowImportBackup] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'ok' | 'danger';
    message: string;
  } | null>(null);

  const handleExportBackup = () => {
    const json = serializeBackup(workbook);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `multi-node-inventory-reconciliation-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner({
      kind: 'ok',
      message: `Backup exported as multi-node-inventory-reconciliation-backup-${dateStamp}.json.`,
    });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      <TopNav
        activeSheet={activeSheet}
        onSelectSheet={setActiveSheet}
        anomalyCount={reconciliation.summary.anomalyCount}
      />

      <main
        className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-12"
        style={{ maxWidth: '1400px' }}
      >
        <WorkspaceBar
          activeSheet={activeSheet}
          lastSavedAt={lastSavedAt}
          cutOffTime={workbook.config.cutOffTime}
          onOpenCsvImport={() => setCsvModalTarget(defaultCsvTargetForSheet(activeSheet))}
          onExportBackup={handleExportBackup}
          onOpenImportBackup={() => setShowImportBackup(true)}
          onOpenResetModal={() => setShowResetModal(true)}
          statusBanner={statusBanner}
          onDismissBanner={() => setStatusBanner(null)}
        />

        {activeSheet === 'dashboard' && (
          <DashboardView
            config={workbook.config}
            rows={reconciliation.rows}
            summary={reconciliation.summary}
            onInspectSku={inspectSkuInCalcEngine}
            onNavigateSheet={setActiveSheet}
          />
        )}

        {activeSheet === 'config-master' && (
          <ConfigMasterView
            config={workbook.config}
            skuMaster={workbook.skuMaster}
            reconciledRows={reconciliation.rows}
            onUpdateConfig={updateConfig}
            onUpdateSku={updateSkuItem}
            onAddSku={() => addSkuItem()}
            onDeleteSku={deleteSkuItem}
          />
        )}

        {activeSheet === 'import-shopify' && (
          <ImportSheetView
            node="shopify"
            rows={workbook.importShopify}
            skuMaster={workbook.skuMaster}
            stats={reconciliation.summary.cleanedRowsStats.shopify}
            onUpdateRow={(id, patch) => updateImportRow('shopify', id, patch)}
            onAddRow={() => addImportRow('shopify')}
            onDeleteRow={(id) => deleteImportRow('shopify', id)}
            onRemoveBlankRows={() => removeBlankImportRows('shopify')}
            onOpenCsvImport={() => setCsvModalTarget('shopify')}
          />
        )}

        {activeSheet === 'import-wms' && (
          <ImportSheetView
            node="wms"
            rows={workbook.importWms}
            skuMaster={workbook.skuMaster}
            stats={reconciliation.summary.cleanedRowsStats.wms}
            onUpdateRow={(id, patch) => updateImportRow('wms', id, patch)}
            onAddRow={() => addImportRow('wms')}
            onDeleteRow={(id) => deleteImportRow('wms', id)}
            onRemoveBlankRows={() => removeBlankImportRows('wms')}
            onOpenCsvImport={() => setCsvModalTarget('wms')}
          />
        )}

        {activeSheet === 'import-3pl' && (
          <ImportSheetView
            node="tpl"
            rows={workbook.import3pl}
            skuMaster={workbook.skuMaster}
            stats={reconciliation.summary.cleanedRowsStats.tpl}
            onUpdateRow={(id, patch) => updateImportRow('tpl', id, patch)}
            onAddRow={() => addImportRow('tpl')}
            onDeleteRow={(id) => deleteImportRow('tpl', id)}
            onRemoveBlankRows={() => removeBlankImportRows('tpl')}
            onOpenCsvImport={() => setCsvModalTarget('tpl')}
          />
        )}

        {activeSheet === 'calc-engine' && (
          <CalcEngineView
            config={workbook.config}
            rows={reconciliation.rows}
            unmapped={reconciliation.unmapped}
            summary={reconciliation.summary}
            highlightedSku={highlightedSku}
            onClearHighlight={() => setHighlightedSku(null)}
            onAddUnmappedToMaster={(sku) => {
              addSkuItem({
                sku,
                productName: `Unmapped Legacy Item (${sku})`,
                category: 'Uncategorized',
                unitCost: 25.0,
              });
              setStatusBanner({
                kind: 'ok',
                message: `Added ${sku} to Config Master with default $25.00 unit cost. Adjust cost in Config Master if needed.`,
              });
            }}
          />
        )}
      </main>

      {/* Required Footer Disclaimer */}
      <footer
        className="w-full py-5"
        style={{
          borderTop: '1px solid var(--border)',
          backgroundColor: 'var(--bg)',
        }}
      >
        <div
          className="mx-auto px-4 sm:px-6 lg:px-10 text-[12px] text-center sm:text-left"
          style={{ maxWidth: '1400px', color: 'var(--muted)' }}
        >
          All data in this tool is stored in your browser&apos;s localStorage. The page itself does
          not retain any user data.
        </div>
      </footer>

      {/* Modals */}
      {csvModalTarget && (
        <BulkCsvImportModal
          defaultTarget={csvModalTarget}
          onClose={() => setCsvModalTarget(null)}
          onImportConfig={(items, mode) => {
            replaceSkuMaster(items, mode);
            setActiveSheet('config-master');
            setStatusBanner({
              kind: 'ok',
              message: `Imported ${items.length} SKU records into Config Master (${mode} mode).`,
            });
          }}
          onImportNode={(node, rows, mode) => {
            bulkImportRows(node, rows, mode);
            const targetSheet: SheetId =
              node === 'shopify'
                ? 'import-shopify'
                : node === 'wms'
                  ? 'import-wms'
                  : 'import-3pl';
            setActiveSheet(targetSheet);
            const label = node === 'shopify' ? 'Import Shopify' : node === 'wms' ? 'Import WMS' : 'Import 3PL';
            setStatusBanner({
              kind: 'ok',
              message: `Imported ${rows.length} rows into ${label} (${mode} mode). All formulas recalculated.`,
            });
          }}
        />
      )}

      {showImportBackup && (
        <ImportBackupModal
          onClose={() => setShowImportBackup(false)}
          onRestore={(data) => {
            restoreWorkbook(data);
            setStatusBanner({
              kind: 'ok',
              message: `Restored workbook backup (${data.skuMaster.length} SKUs across all nodes).`,
            });
          }}
        />
      )}

      {showResetModal && (
        <ResetDataModal
          onClose={() => setShowResetModal(false)}
          onConfirmReset={() => {
            resetWorkbook();
            setHighlightedSku(null);
            setStatusBanner({
              kind: 'ok',
              message: 'Workbook data has been reset to the initial sample dataset.',
            });
          }}
        />
      )}
    </div>
  );
}
