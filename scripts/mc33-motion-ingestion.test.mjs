import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { assertContractFingerprint } from './mc32-contract-pin.mjs';
import { createMc33MotionIngestion, mc33MotionSample } from './mc33-motion-ingestion.mjs';

test('shared MC-32 contract feeds only authorized synthetic observations and recovers', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const pin = JSON.parse(readFileSync(new URL('./mc32-contract-pin.json', import.meta.url)));
  assertContractFingerprint(marine, pin.sha256);
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  let now = Date.parse('2026-01-01T12:00:01.000Z');
  const ingestion = createMc33MotionIngestion(contract, () => now);
  const stamp = () => new Date(now - 1).toISOString();
  try {
    const heading = mc33MotionSample('heading', 'heading-1', Math.PI / 2, stamp());
    const speed = mc33MotionSample('speed', 'speed-1', 1852 / 3600, stamp());
    assert.equal(ingestion.submit(heading), 'ADMITTED');
    assert.equal(ingestion.submit(speed), 'ADMITTED');
    let accepted = ingestion.read();
    assert.equal(accepted.heading.value, 90);
    assert.ok(Math.abs(accepted.speed.value - 1) < 1e-12);
    assert.equal(accepted.provenance.version, '1.0');
    assert.equal('token' in accepted, false);
    assert.equal('session' in accepted, false);
    let recovery = 0;
    for (const [bad, reason] of [
      [{ ...heading, sourceId: 'unknown' }, 'IDENTITY_MISMATCH'],
      [{ ...heading, deviceId: 'other-vessel' }, 'IDENTITY_MISMATCH'],
      [{ ...heading, version: '2.0' }, 'UNSUPPORTED_VERSION'],
      [{ ...heading, id: 'bad-unit', unit: 'degrees' }, 'UNSUPPORTED_UNIT'],
      [{ ...heading, id: 'bad-value', value: NaN }, 'INVALID_VALUE'],
      [heading, 'DUPLICATE'],
    ]) {
      assert.equal(ingestion.submit(bad), reason);
      assert.deepEqual(ingestion.read(), accepted);
      now += 1000;
      assert.equal(
        ingestion.submit(mc33MotionSample('heading', `recovery-${recovery++}`, Math.PI, stamp())),
        'ADMITTED',
      );
      accepted = ingestion.read();
      assert.equal(accepted.heading.value, 180);
    }
    now += 1000;
    assert.equal(
      ingestion.submit(mc33MotionSample('heading', 'heading-2', Math.PI, stamp())),
      'ADMITTED',
    );
    assert.equal(ingestion.read().heading.value, 180);
    now += 60_000;
    assert.deepEqual(ingestion.read(), { error: 'EXPIRED_CREDENTIAL' });
  } finally {
    ingestion.close();
  }
});

test('MC-32 grants are restricted to the selected synthetic device', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  const now = () => Date.parse('2026-01-01T12:00:01.000Z');
  const stamp = new Date(now() - 1).toISOString();
  const first = createMc33MotionIngestion(contract, now, 'DEMO-VESSEL-01');
  const second = createMc33MotionIngestion(contract, now, 'DEMO-VESSEL-02');
  try {
    const sample = mc33MotionSample('heading', 'one', Math.PI, stamp, 'DEMO-VESSEL-02');
    assert.equal(first.submit(sample), 'IDENTITY_MISMATCH');
    assert.equal(first.read().heading, null);
    assert.equal(
      first.submit(mc33MotionSample('heading', 'own', Math.PI / 2, stamp, 'DEMO-VESSEL-01')),
      'ADMITTED',
    );
    assert.equal(first.read().heading.value, 90);
    assert.equal(second.submit(sample), 'ADMITTED');
    assert.equal(second.read().provenance.deviceId, 'DEMO-VESSEL-02');
  } finally {
    first.close();
    second.close();
  }
});
