import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { admitMc34Speed } from './mc34-motion.mjs';

test('dynamic synthetic speed passes through MC-32 and invalid input cannot be admitted', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  const now = () => Date.parse('2026-01-01T12:00:00.000Z');
  const result = admitMc34Speed(contract, 6, now);
  assert.ok(Math.abs(result.value - 6) < 1e-10);
  assert.equal(result.unit, 'm/s');
  assert.equal(result.provenance.boundary, 'MC32_SYNTHETIC_SERVER');
  assert.equal(result.provenance.session, 'ephemeral');
  assert.equal(result.provenance.deviceId, 'DEMO-VESSEL-01');
  const second = admitMc34Speed(contract, 3, now, 'DEMO-VESSEL-02');
  assert.equal(second.provenance.deviceId, 'DEMO-VESSEL-02');
  assert.equal(second.provenance.boundary, 'MC32_SYNTHETIC_SERVER');
  assert.throws(() => admitMc34Speed(contract, 3, now, 'REAL-VESSEL'), /INVALID_DEMO_VESSEL/);
  assert.ok(admitMc34Speed(contract, -1, now).error);
  assert.equal(admitMc34Speed(contract, '6', now).error, 'INVALID_VALUE');
  assert.equal(admitMc34Speed(contract, 6, () => NaN).error, 'INVALID_CLOCK');
  assert.ok(Math.abs(admitMc34Speed(contract, 2, now).value - 2) < 1e-10);
});
