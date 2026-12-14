import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedWorkbookData } from '../data/seedData';
import { computeReconciliation, normalizeSku } from './reconciliation';
import { parseBulkCsvForSheet, serializeBackup, validateAndParseBackup } from './io';

test('normalizeSku trims spaces, NBSPs, and uppercases SKU codes', () => {
  assert.equal(normalizeSku('  tw-out-104 \t '), 'TW-OUT-104');
  assert.equal(normalizeSku('\u00A0sku-99 '), 'SKU-99');
  assert.equal(normalizeSku('   '), '');
});

test('computeReconciliation accurately evaluates workbook formulas, split bins, and zero-loss surplus', () => {
  const data = createSeedWorkbookData();
  const result = computeReconciliation(data);

  // TW-OUT-101: Shopify 420, WMS 417 (var +3, loss 3*148=444), 3PL 402 (var +18, loss 18*148=2664)
  const overcoat = result.rows.find((r) => r.sku === 'TW-OUT-101');
  assert.ok(overcoat);
  assert.equal(overcoat.shopifyQty, 420);
  assert.equal(overcoat.wmsQty, 417);
  assert.equal(overcoat.tplQty, 402);
  assert.equal(overcoat.wmsVariance, 3);
  assert.equal(overcoat.wmsFinancialLoss, 444);
  assert.equal(overcoat.tplVariance, 18);
  assert.equal(overcoat.tplFinancialLoss, 2664);
  assert.equal(overcoat.totalFinancialLoss, 3108);
  assert.equal(overcoat.tplBreached, true);
  assert.equal(overcoat.wmsBreached, false);
  assert.equal(overcoat.status, 'Action Required');

  // Split-bin aggregation: TW-DEN-305 has 500 + 332 = 832 in WMS
  const denim = result.rows.find((r) => r.sku === 'TW-DEN-305');
  assert.ok(denim);
  assert.equal(denim.shopifyQty, 840);
  assert.equal(denim.wmsQty, 832);
  assert.equal(denim.wmsVariance, 8);
  assert.equal(denim.wmsFinancialLoss, 512);
  assert.equal(denim.wmsRowCount, 2);

  // Surplus / negative variance: TW-BAG-509 has Shopify 470, WMS 473 -> ΔQ_wms = -3, loss = $0
  const pack = result.rows.find((r) => r.sku === 'TW-BAG-509');
  assert.ok(pack);
  assert.equal(pack.wmsVariance, -3);
  assert.equal(pack.wmsShrinkageUnits, 0);
  assert.equal(pack.wmsFinancialLoss, 0);

  // Unmapped SKU detection: legacy-9901 in 3PL
  assert.equal(result.unmapped.length, 1);
  assert.equal(result.unmapped[0].cleanedSku, 'LEGACY-9901');
  assert.equal(result.unmapped[0].tplQty, 24);

  // Summary SLA check: 3PL shrinkage rate exceeds 0.2% SLA
  assert.equal(result.summary.tplSlaBreached, true);
  assert.ok(result.summary.totalFinancialLoss > 0);
  assert.ok(result.summary.tplClaimableLoss > 0);
  assert.equal(result.summary.topLossSkus.length, 10);
});

test('parseBulkCsvForSheet tolerates leading blank/metadata rows and messy casing', () => {
  const messyCsv = [
    ',,,',
    '3PL Weekly Export Report,,,',
    ',,,',
    'Raw SKU,Physical Qty,Facility,Notes',
    '"  tw-out-101 ",410,3PL-NJ Hub,"Recounted, dock B"',
    'TW-SHU-401,255,3PL-NJ Hub,Verified',
  ].join('\n');

  const parsed = parseBulkCsvForSheet('tpl', messyCsv);
  assert.equal(parsed.ok, true);
  if (parsed.ok && parsed.target === 'tpl') {
    assert.equal(parsed.rows.length, 2);
    assert.equal(parsed.rows[0].rawSku, '  tw-out-101 ');
    assert.equal(parsed.rows[0].quantity, '410');
    assert.equal(parsed.rows[0].referenceNote, 'Recounted, dock B');
  }
});

test('backup serialization and validation round-trips cleanly and rejects invalid JSON', () => {
  const seed = createSeedWorkbookData();
  const json = serializeBackup(seed);
  const restored = validateAndParseBackup(json);
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(restored.data.skuMaster.length, seed.skuMaster.length);
    assert.equal(restored.data.config.slaAllowancePct, 0.2);
  }

  const badJson = validateAndParseBackup('{not-valid');
  assert.equal(badJson.ok, false);

  const missingTables = validateAndParseBackup(JSON.stringify({ config: {} }));
  assert.equal(missingTables.ok, false);
});
