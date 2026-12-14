import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSeedWorkbookData } from '../data/seedData';
import type {
  GlobalConfig,
  ImportNodeType,
  RawImportRow,
  SheetId,
  SkuMasterItem,
  WorkbookData,
} from '../types/workbook';
import { computeReconciliation } from '../utils/reconciliation';

const STORAGE_KEY = 'theseus-workshop-inventory-reconciliation-v1';
const SAVED_AT_KEY = 'theseus-workshop-inventory-reconciliation-saved-at-v1';

const VALID_SHEETS: SheetId[] = [
  'dashboard',
  'config-master',
  'import-shopify',
  'import-wms',
  'import-3pl',
  'calc-engine',
];

function readSheetFromHash(): SheetId {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as SheetId;
  return VALID_SHEETS.includes(raw) ? raw : 'dashboard';
}

function loadInitialWorkbook(): { data: WorkbookData; savedAt: string } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const savedAt = window.localStorage.getItem(SAVED_AT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkbookData;
      if (
        parsed &&
        parsed.config &&
        Array.isArray(parsed.skuMaster) &&
        Array.isArray(parsed.importShopify) &&
        Array.isArray(parsed.importWms) &&
        Array.isArray(parsed.import3pl)
      ) {
        return {
          data: parsed,
          savedAt: savedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fallback cleanly to deterministic seed data if localStorage is unavailable or corrupted
  }
  const seed = createSeedWorkbookData();
  const now = new Date().toISOString();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    window.localStorage.setItem(SAVED_AT_KEY, now);
  } catch {
    // Ignore storage quota errors
  }
  return { data: seed, savedAt: now };
}

export function useWorkbookState() {
  const initial = useMemo(() => loadInitialWorkbook(), []);
  const [workbook, setWorkbook] = useState<WorkbookData>(initial.data);
  const [lastSavedAt, setLastSavedAt] = useState<string>(initial.savedAt);
  const [activeSheet, setActiveSheetState] = useState<SheetId>(() => readSheetFromHash());
  const [highlightedSku, setHighlightedSku] = useState<string | null>(null);

  // Sync hash routing without BrowserRouter (safe for GitHub Pages subpath deployment)
  useEffect(() => {
    const onHashChange = () => {
      setActiveSheetState(readSheetFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveSheet = useCallback((sheet: SheetId) => {
    setActiveSheetState(sheet);
    if (window.location.hash !== `#${sheet}`) {
      window.location.hash = `#${sheet}`;
    }
  }, []);

  const commitChange = useCallback((updater: (prev: WorkbookData) => WorkbookData) => {
    setWorkbook((prev) => {
      const next = updater(prev);
      const now = new Date().toISOString();
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.localStorage.setItem(SAVED_AT_KEY, now);
      } catch {
        // Ignore storage write failure in restricted privacy modes
      }
      setLastSavedAt(now);
      return next;
    });
  }, []);

  const reconciliation = useMemo(() => computeReconciliation(workbook), [workbook]);

  // Config_Master mutators
  const updateConfig = useCallback(
    (patch: Partial<GlobalConfig>) => {
      commitChange((prev) => ({
        ...prev,
        config: { ...prev.config, ...patch },
      }));
    },
    [commitChange]
  );

  const updateSkuItem = useCallback(
    (id: string, patch: Partial<SkuMasterItem>) => {
      commitChange((prev) => ({
        ...prev,
        skuMaster: prev.skuMaster.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }));
    },
    [commitChange]
  );

  const addSkuItem = useCallback(
    (initialItem?: Partial<SkuMasterItem>) => {
      const newItem: SkuMasterItem = {
        id: `sku-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sku: initialItem?.sku ?? `TW-NEW-${String(Math.floor(100 + Math.random() * 900))}`,
        productName: initialItem?.productName ?? 'New Product Item',
        category: initialItem?.category ?? 'General',
        unitCost: initialItem?.unitCost ?? 45.0,
        customQtyThreshold: initialItem?.customQtyThreshold ?? null,
      };
      commitChange((prev) => ({
        ...prev,
        skuMaster: [...prev.skuMaster, newItem],
      }));
    },
    [commitChange]
  );

  const deleteSkuItem = useCallback(
    (id: string) => {
      commitChange((prev) => ({
        ...prev,
        skuMaster: prev.skuMaster.filter((item) => item.id !== id),
      }));
    },
    [commitChange]
  );

  const replaceSkuMaster = useCallback(
    (items: SkuMasterItem[], mode: 'replace' | 'append') => {
      commitChange((prev) => ({
        ...prev,
        skuMaster: mode === 'replace' ? items : [...prev.skuMaster, ...items],
      }));
    },
    [commitChange]
  );

  // Import sheets mutators
  const nodeKey = (node: ImportNodeType): 'importShopify' | 'importWms' | 'import3pl' => {
    if (node === 'shopify') return 'importShopify';
    if (node === 'wms') return 'importWms';
    return 'import3pl';
  };

  const updateImportRow = useCallback(
    (node: ImportNodeType, id: string, patch: Partial<RawImportRow>) => {
      const key = nodeKey(node);
      commitChange((prev) => ({
        ...prev,
        [key]: prev[key].map((row) => (row.id === id ? { ...row, ...patch } : row)),
      }));
    },
    [commitChange]
  );

  const addImportRow = useCallback(
    (node: ImportNodeType) => {
      const key = nodeKey(node);
      const defaultLocation =
        node === 'shopify' ? 'Online Store' : node === 'wms' ? 'WH-East' : '3PL-NJ Hub';
      const newRow: RawImportRow = {
        id: `${node}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        rawSku: '',
        location: defaultLocation,
        quantity: '0',
        referenceNote: 'Manual entry',
      };
      commitChange((prev) => ({
        ...prev,
        [key]: [...prev[key], newRow],
      }));
    },
    [commitChange]
  );

  const deleteImportRow = useCallback(
    (node: ImportNodeType, id: string) => {
      const key = nodeKey(node);
      commitChange((prev) => ({
        ...prev,
        [key]: prev[key].filter((row) => row.id !== id),
      }));
    },
    [commitChange]
  );

  const removeBlankImportRows = useCallback(
    (node: ImportNodeType) => {
      const key = nodeKey(node);
      commitChange((prev) => ({
        ...prev,
        [key]: prev[key].filter((row) => row.rawSku.trim() !== ''),
      }));
    },
    [commitChange]
  );

  const bulkImportRows = useCallback(
    (node: ImportNodeType, rows: RawImportRow[], mode: 'replace' | 'append') => {
      const key = nodeKey(node);
      commitChange((prev) => ({
        ...prev,
        [key]: mode === 'replace' ? rows : [...prev[key], ...rows],
      }));
    },
    [commitChange]
  );

  const restoreWorkbook = useCallback(
    (data: WorkbookData) => {
      commitChange(() => data);
    },
    [commitChange]
  );

  const resetWorkbook = useCallback(() => {
    commitChange(() => createSeedWorkbookData());
  }, [commitChange]);

  const inspectSkuInCalcEngine = useCallback(
    (sku: string) => {
      setHighlightedSku(sku);
      setActiveSheet('calc-engine');
    },
    [setActiveSheet]
  );

  return {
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
  };
}
