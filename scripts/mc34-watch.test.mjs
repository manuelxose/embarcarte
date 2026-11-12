import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mc34Watch } from '../preview/landing/mc34-watch.ts';

const identity = { vessel: 'VESSEL-1', session: 'SESSION-1', sourceId: 'SOURCE-1' };
const time = Date.parse('2026-01-01T12:00:00.000Z');
const sample = {
  id: '1',
  version: 1,
  vessel: identity.vessel,
  session: identity.session,
  sourceId: identity.sourceId,
  sensorId: 'SIM-SPEED',
  kind: 'speed',
  value: 2,
  unit: 'm/s',
  observedAt: new Date(time).toISOString(),
};

test('only authorized fresh observations change the monitored state; valid input recovers', () => {
  const watch = new Mc34Watch(identity);
  assert.equal(watch.ingest(sample, identity, time), 'ACCEPTED');
  const before = structuredClone(watch.measurement);
  for (const [mutation, actor, now] of [
    [{ id: '2', vessel: 'OTHER' }, identity, time],
    [{ id: '2', sourceId: 'OTHER' }, identity, time],
    [{ id: '2', unit: 'kn' }, identity, time],
    [{ id: '2', value: -1 }, identity, time],
    [{ id: '2', version: 2 }, identity, time],
    [{ id: '2' }, { ...identity, session: 'OTHER' }, time],
    [{ id: '2' }, { ...identity, vessel: 'OTHER' }, time],
    [{ id: '2' }, identity, time + 60_001],
  ]) {
    assert.notEqual(watch.ingest({ ...sample, ...mutation }, actor, now), 'ACCEPTED');
    assert.deepEqual(watch.measurement, before);
  }
  assert.equal(watch.ingest(sample, identity, time), 'DUPLICATE');
  assert.equal(watch.ingest({ ...sample, value: 6 }, identity, time), 'CONFLICT');
  assert.equal(watch.alerts.length, 0);
  assert.equal(watch.status(time + 60_001), 'stale');
  watch.connected = false;
  assert.equal(watch.status(time), 'unavailable');
  assert.equal(watch.ingest({ ...sample, id: '3' }, identity, time), 'OFFLINE');
  watch.connected = true;
  assert.equal(
    watch.ingest(
      { ...sample, id: '3', observedAt: new Date(time + 1).toISOString() },
      identity,
      time + 1,
    ),
    'ACCEPTED',
  );
  assert.equal(watch.status(time + 1), 'current');
});

test('alert acknowledgement and simulated notification preserve authorization and retry', () => {
  const watch = new Mc34Watch(identity);
  assert.equal(watch.ingest({ ...sample, value: 6 }, identity, time), 'ACCEPTED');
  assert.equal(watch.alerts.length, 1);
  assert.equal(watch.acknowledge('1', 'ack', { ...identity, session: 'OTHER' }), 'UNAUTHORIZED');
  assert.equal(watch.alerts[0].acknowledged, false);
  assert.equal(watch.acknowledge('1', 'ack', identity), 'ACKNOWLEDGED');
  assert.equal(watch.acknowledge('1', 'ack', identity), 'DUPLICATE');
  watch.connected = false;
  assert.equal(watch.deliver('1', identity, true), 'OFFLINE');
  assert.equal(watch.alerts[0].delivery, 'pending');
  watch.connected = true;
  assert.equal(watch.deliver('1', { ...identity, vessel: 'OTHER' }, true), 'UNAUTHORIZED');
  assert.equal(watch.deliver('1', identity, false), 'FAILED');
  assert.equal(watch.alerts[0].delivery, 'failed');
  assert.equal(watch.deliver('1', identity, true), 'DELIVERED');
  assert.equal(watch.deliver('1', identity, true), 'DUPLICATE');
});

test('malformed messages and foreign sessions cannot mutate monitored or alert state', () => {
  const watch = new Mc34Watch(identity);
  const other = new Mc34Watch({ ...identity, vessel: 'VESSEL-2', session: 'SESSION-2' });
  assert.equal(watch.ingest({ ...sample, value: 6 }, identity, time), 'ACCEPTED');
  assert.equal(other.ingest({ ...sample, value: 6 }, identity, time), 'UNAUTHORIZED');
  assert.equal(other.measurement, null);
  assert.deepEqual(other.alerts, []);
  assert.equal(watch.ingest(null, identity, time), 'UNAUTHORIZED');
  assert.equal(watch.ingest(sample, null, time), 'UNAUTHORIZED');
  assert.equal(watch.ingest({ ...sample, id: '2', extra: true }, identity, time), 'INVALID_DATA');
  assert.equal(
    watch.ingest(
      Object.fromEntries(Object.entries({ ...sample, value: 6 }).reverse()),
      identity,
      time,
    ),
    'DUPLICATE',
  );
  const exposed = watch.alerts;
  exposed[0].acknowledged = true;
  exposed[0].delivery = 'delivered';
  watch.measurement.value = 100;
  watch.identity.session = 'OTHER';
  assert.equal(watch.alerts[0].acknowledged, false);
  assert.equal(watch.alerts[0].delivery, 'pending');
  assert.equal(watch.measurement.value, 6);
  assert.equal(watch.acknowledge('1', null, identity), 'INVALID_ACKNOWLEDGEMENT');
  assert.equal(watch.deliver('1', identity, 'yes'), 'INVALID_DELIVERY');
  assert.equal(watch.acknowledge('1', 'ack', { ...identity, vessel: 'VESSEL-2' }), 'UNAUTHORIZED');
  assert.equal(watch.acknowledge('1', 'ack', identity), 'ACKNOWLEDGED');
  assert.equal(watch.deliver('1', identity, false), 'FAILED');
  assert.equal(watch.deliver('1', identity, true), 'DELIVERED');
});
