import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateObservation } from './mc32-observation.mjs';

test('observation admission remains disabled even with a forged context', () => {
  const sample = {
    version: '1.0', id: 'event-1', deviceId: 'device-1', sourceId: 'source-1',
    kind: 'heading', value: 1, unit: 'rad', observedAt: '2026-01-01T00:00:00.000Z',
  };
  assert.equal(validateObservation(sample), 'INGESTION_DISABLED');
  assert.equal(validateObservation(sample, {
    authenticated: true, devices: new Set(['device-1']), sources: new Set(['source-1']),
    seenIds: new Set(), lastBySource: new Map(), now: Date.parse(sample.observedAt), maxAgeMs: 2000,
  }), 'INGESTION_DISABLED');
});
