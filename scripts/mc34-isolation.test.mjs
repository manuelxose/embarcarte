import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mc34Scenarios } from '../preview/landing/mc34-scenarios.ts';
import { Mc34Hub } from '../preview/landing/mc34-hub.ts';
import { testMc34Isolation } from '../preview/landing/mc34-isolation.ts';

test('cross-vessel diagnostic rejects the event without changing either vessel data', () => {
  const simulation = new Mc34Scenarios(
    'DEMO-VESSEL-01',
    'session-one',
    Date.parse('2026-01-01T12:00:00.000Z'),
  );
  simulation.submit(6);
  const before = {
    hub: simulation.hub.read(),
    measurement: simulation.watch.measurement,
    alerts: simulation.watch.alerts,
  };
  assert.deepEqual(testMc34Isolation(simulation), {
    rejected: true,
    reason: 'UNAUTHORIZED',
    unchanged: true,
  });
  assert.deepEqual(
    {
      hub: simulation.hub.read(),
      measurement: simulation.watch.measurement,
      alerts: simulation.watch.alerts,
    },
    before,
  );
  simulation.hub = new Mc34Hub(
    simulation.identity.vessel,
    simulation.identity.session,
    () => simulation.time,
  );
  assert.deepEqual(testMc34Isolation(simulation), {
    rejected: false,
    reason: 'NO_SOURCE_OBSERVATION',
    unchanged: true,
  });
});
