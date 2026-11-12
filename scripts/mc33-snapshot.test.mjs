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
