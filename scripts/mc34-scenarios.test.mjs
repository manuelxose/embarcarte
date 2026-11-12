import test from 'node:test';
import assert from 'node:assert/strict';
import { Mc34Scenarios, MC34_SCENARIOS } from '../preview/landing/mc34-scenarios.ts';

const checks = {
  NORMAL_OPERATION: (s) => assert.equal(s.hub.read().status, 'normal'),
  HUB_DISCONNECTED: (s) => assert.equal(s.hub.read().gatewayConnected, false),
  HUB_RECOVERY: (s) => assert.equal(s.hub.read().status, 'normal'),
  SENSOR_DISCONNECTED: (s) => assert.equal(s.hub.read().sourceConnected, false),
  SENSOR_INVALID: (s) => assert.equal(s.hub.read().error, 'INVALID_DATA'),
  SENSOR_STALE: (s) => assert.equal(s.hub.read().status, 'stale'),
  SENSOR_RECOVERY: (s) => assert.equal(s.hub.read().status, 'normal'),
  DISPLAY_CONNECTION_LOST: (s) => assert.equal(s.displayConnected, false),
  DISPLAY_RECOVERY: (s) => assert.equal(s.displayConnected, true),
  WATCH_ALERT_TRIGGERED: (s) => assert.equal(s.watch.alerts[0].delivery, 'pending'),
  WATCH_ALERT_ACKNOWLEDGED: (s) => assert.equal(s.watch.alerts[0].acknowledged, true),
  WATCH_NETWORK_LOSS: (s) => assert.equal(s.watch.status(s.time), 'unavailable'),
  WATCH_NOTIFICATION_FAILED: (s) => assert.equal(s.watch.alerts[0].delivery, 'failed'),
  WATCH_RECOVERY: (s) => {
    assert.equal(s.watch.status(s.time), 'current');
    assert.equal(s.watch.alerts[0].delivery, 'delivered');
  },
  UNAUTHORIZED_SOURCE: (s) => assert.equal(s.hub.read().error, 'UNAUTHORIZED'),
  INVALID_CAPABILITY: (s) => assert.equal(s.hub.read().error, 'UNSUPPORTED_CAPABILITY'),
  CONTRACT_INCOMPATIBLE: (s) => assert.equal(s.hub.read().error, 'INCOMPATIBLE_CONTRACT'),
};

for (const name of MC34_SCENARIOS) {
  test(`${name}: deterministic result and normal recovery`, () => {
    const s = new Mc34Scenarios('vessel', 'session', Date.parse('2026-01-01T12:00:00.000Z'));
    s.apply(name);
    checks[name](s);
    const snapshot = JSON.stringify([
      s.hub.read(),
      s.watch.status(s.time),
      s.watch.alerts,
      s.displayConnected,
    ]);
    s.apply(name);
    checks[name](s);
    assert.equal(
      JSON.stringify([s.hub.read(), s.watch.status(s.time), s.watch.alerts, s.displayConnected]),
      snapshot,
    );
    s.apply('NORMAL_OPERATION');
    assert.equal(s.hub.read().status, 'normal');
    assert.equal(s.watch.status(s.time), 'current');
    assert.equal(s.displayConnected, true);
  });
}

test('unknown scenario is rejected without changing state', () => {
  const s = new Mc34Scenarios('vessel', 'session', 0);
  assert.throws(() => s.apply('UNKNOWN'), /UNKNOWN_SCENARIO/);
  assert.equal(s.hub.read().status, 'normal');
});
