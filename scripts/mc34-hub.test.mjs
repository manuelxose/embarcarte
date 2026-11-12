import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mc34Hub } from '../preview/landing/mc34-hub.ts';

test('local simulated readings reject defects without corrupting history and recover', () => {
  let now = Date.parse('2026-01-01T12:00:00.000Z');
  const hub = new Mc34Hub('vessel', 'session', () => now);
  const sample = () => ({
    version: 1,
    id: `event-${now}`,
    vessel: 'vessel',
    session: 'session',
    sourceId: 'SIM-SENSE',
    sensorId: 'SIM-SPEED',
    kind: 'speed',
    value: 2,
    unit: 'm/s',
    observedAt: new Date(now).toISOString(),
  });
  assert.equal(hub.submit(sample()), true);
  for (const change of [
    { unit: 'kn' },
    { unit: undefined },
    { value: -1 },
    { value: NaN },
    { sourceId: 'other' },
    { sensorId: 'other' },
    { vessel: 'other' },
    { session: 'other' },
    { version: 2 },
    { kind: 'other' },
    { observedAt: '2025-12-31T23:00:00.000Z' },
  ]) {
    const previous = hub.read().latest;
    now += 1000;
    assert.equal(hub.submit({ ...sample(), ...change }), false);
    assert.deepEqual(hub.read().latest, previous);
    assert.equal(hub.read().status, 'invalid');
    assert.equal(hub.submit(sample()), true);
    assert.equal(hub.read().status, 'normal');
  }
  const last = hub.read().latest;
  assert.equal(hub.submit(last), false);
  assert.equal(hub.read().error, 'DUPLICATE');
  assert.equal(hub.submit({ ...last, value: 3 }), false);
  assert.equal(hub.read().error, 'CONFLICTING_DUPLICATE');
  assert.deepEqual(hub.read().latest, last);
  now += 1000;
  assert.equal(hub.submit(sample()), true);
  hub.disconnectSource();
  assert.equal(hub.read().status, 'disconnected');
  now += 1000;
  assert.equal(hub.submit(sample()), false);
  hub.connectSource();
  assert.equal(hub.read().status, 'invalid');
  assert.equal(hub.submit(sample()), true);
  hub.disconnectGateway();
  assert.equal(hub.read().status, 'disconnected');
  hub.connectGateway();
  now += 1000;
  assert.equal(hub.submit(sample()), true);
  now += 60_001;
  assert.equal(hub.read().status, 'stale');
  assert.equal(hub.submit(sample()), true);
  assert.equal(hub.read().status, 'normal');
});
