import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMc33Snapshot } from './mc33-snapshot.mjs';

test('snapshot publishes four admitted families in one synthetic session', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  const snapshot = createMc33Snapshot(contract, () => Date.parse('2026-01-01T12:00:00.000Z'));
  assert.deepEqual(Object.keys(snapshot), ['position', 'ais', 'weather', 'motion']);
  assert.equal(new Set(Object.values(snapshot).map((sample) => sample.session)).size, 1);
  assert.equal(snapshot.motion.data.provenance.version, '1.0');
  assert.equal(snapshot.ais.data.targetId, 'SIM-101');
});

test('separate fleet vessels have separate admitted identities and sessions', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  const now = () => Date.parse('2026-01-01T12:00:00.000Z');
  const first = createMc33Snapshot(contract, now, 'DEMO-VESSEL-01');
  const second = createMc33Snapshot(contract, now, 'DEMO-VESSEL-02');
  assert.notEqual(first.position.session, second.position.session);
  for (const sample of Object.values(second)) {
    assert.equal(sample.vessel, 'DEMO-VESSEL-02');
    assert.equal(sample.device, 'DEMO-VESSEL-02');
    assert.equal(sample.session, second.position.session);
  }
  assert.equal(second.motion.data.provenance.deviceId, 'DEMO-VESSEL-02');
  assert.throws(() => createMc33Snapshot(contract, now, 'REAL-VESSEL'), /INVALID_DEMO_VESSEL/);
});
