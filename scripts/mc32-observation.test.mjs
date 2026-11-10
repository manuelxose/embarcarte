import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateObservation } from './mc32-observation.mjs';

const sample = {
  version: '1.0',
  id: 'event-1',
  deviceId: 'device-1',
  sourceId: 'source-1',
  kind: 'heading',
  value: 1,
  unit: 'rad',
  observedAt: '2026-01-01T00:00:00.000Z',
};
const context = {
  devices: new Set(['device-1']),
  sources: new Set(['source-1']),
  now: Date.parse('2026-01-01T00:00:01.000Z'),
  maxAgeMs: 2000,
  seenIds: new Set(),
  lastBySource: new Map(),
};

test('controlled baseline and individual invalid mutations', () => {
  assert.equal(validateObservation(sample, context), null);
  assert.equal(validateObservation(sample, { ...context, now: NaN }), 'INVALID_CONTEXT');
  assert.equal(validateObservation(sample, { ...context, maxAgeMs: NaN }), 'INVALID_CONTEXT');
  for (const [mutation, reason] of [
    [{ version: '2.0' }, 'UNSUPPORTED_VERSION'],
    [{ sourceId: 'unknown' }, 'UNKNOWN_SOURCE'],
    [{ deviceId: 'unknown' }, 'UNKNOWN_DEVICE'],
    [{ unit: 'degrees' }, 'UNSUPPORTED_UNIT'],
    [{ value: NaN }, 'INVALID_VALUE'],
    [{ observedAt: '2026-02-30T00:00:00.000Z' }, 'INVALID_TIMESTAMP'],
    [{ observedAt: '2026-01-01T00:00:02.000Z' }, 'FUTURE'],
    [{ observedAt: '2025-12-31T23:59:00.000Z' }, 'STALE'],
    [{ extra: true }, 'UNKNOWN_FIELD'],
  ]) {
    assert.equal(validateObservation({ ...sample, ...mutation }, context), reason);
    assert.equal(validateObservation(sample, context), null);
  }
  assert.equal(
    validateObservation(sample, { ...context, seenIds: new Set([sample.id]) }),
    'DUPLICATE',
  );
  assert.equal(
    validateObservation(sample, {
      ...context,
      lastBySource: new Map([['device-1:source-1:heading', Date.parse(sample.observedAt)]]),
    }),
    'OUT_OF_ORDER',
  );
  const { unit, ...missing } = sample;
  assert.equal(validateObservation(missing, context), 'MISSING_FIELD');
});
