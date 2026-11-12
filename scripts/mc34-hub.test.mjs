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

test('simulated vessel and session isolation, malformed input and replay do not replace data', () => {
  let now = Date.parse('2026-01-01T12:00:00.000Z');
  const first = new Mc34Hub('vessel-a', 'session-a', () => now);
  const second = new Mc34Hub('vessel-b', 'session-b', () => now);
  const empty = new Mc34Hub('', '', () => now);
  const sample = {
    version: 1,
    id: 'one',
    vessel: 'vessel-a',
    session: 'session-a',
    sourceId: 'SIM-SENSE',
    sensorId: 'SIM-SPEED',
    kind: 'speed',
    value: 4,
    unit: 'm/s',
    observedAt: new Date(now).toISOString(),
  };
  assert.equal(first.submit(sample), true);
  assert.equal(second.submit(sample), false);
  assert.equal(second.read().latest, null);
  assert.equal(empty.submit({ ...sample, vessel: '', session: '' }), false);
  for (const input of [
    null,
    [],
    { ...sample, id: 'two', extra: true },
    { ...sample, id: 'two', observedAt: new Date(now + 1).toISOString() },
  ]) {
    assert.equal(first.submit(input), false);
    assert.deepEqual(first.read().latest, sample);
  }
  const reordered = Object.fromEntries(Object.entries(sample).reverse());
  assert.equal(first.submit(reordered), false);
  assert.equal(first.read().error, 'DUPLICATE');
  const external = first.read();
  external.latest.value = 99;
  external.history[0].value = 99;
  assert.equal(first.read().latest.value, 4);
  now -= 1;
  assert.equal(first.read().status, 'invalid');
  now += 1001;
  assert.equal(
    first.submit({ ...sample, id: 'recovery', observedAt: new Date(now).toISOString() }),
    true,
  );
  assert.equal(first.read().status, 'normal');
  now = NaN;
  assert.equal(first.read().status, 'stale');
});
