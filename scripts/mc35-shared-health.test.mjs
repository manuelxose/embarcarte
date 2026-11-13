import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc35SharedHealth } from './mc35-shared-health.mjs';
import { createMc35PilotService } from './mc35-pilot-service.mjs';
import { Mc34Scenarios, MC34_SCENARIOS } from '../preview/landing/mc34-scenarios.ts';

test('MC34 scenarios independently inhibit server PILOT and allow safe recovery', () => {
  let permitted = true;
  const authorize = (session, vessel) =>
    permitted && session === 'valid' && vessel === 'DEMO-VESSEL-01';
  const shared = createMc35SharedHealth({
    authorize,
    Scenarios: Mc34Scenarios,
    scenarios: MC34_SCENARIOS,
  });
  const pilot = createMc35PilotService({
    now: () => 1000,
    authorize: (session, vessel) =>
      authorize(session, vessel) && { session, vessel, allowed: true },
    telemetry: ({ session, vessel }) => ({
      heading: 83,
      health: {
        gnss: true,
        headingFresh: true,
        communications: true,
        watchdog: true,
        supervisor: true,
        ...shared.read(session, vessel).health,
      },
    }),
  });
  const send = (id, type) => pilot.command('valid', 'DEMO-VESSEL-01', { id, type, issuedAt: 1000 });
  assert.equal(send('prepare', 'prepare').accepted, true);
  assert.equal(send('arm', 'arm').accepted, true);
  assert.equal(shared.apply('valid', 'DEMO-VESSEL-01', 'HUB_DISCONNECTED').hub.connected, false);
  assert.equal(pilot.read('valid', 'DEMO-VESSEL-01').mode, 'FAULT_LOCKED');
  assert.equal(send('blocked', 'target').accepted, false);
  assert.equal(shared.apply('valid', 'DEMO-VESSEL-01', 'HUB_RECOVERY').health.hub, true);
  assert.equal(send('recover', 'recover').accepted, true);
  assert.equal(shared.apply('valid', 'DEMO-VESSEL-01', 'SENSOR_DISCONNECTED').health.sensor, false);
  assert.equal(send('prepare2', 'prepare').accepted, false);
  assert.equal(shared.apply('valid', 'DEMO-VESSEL-01', 'SENSOR_RECOVERY').health.sensor, true);
  assert.throws(() => shared.read('valid', 'DEMO-VESSEL-02'), /ACCESS_DENIED/);
  permitted = false;
  assert.throws(() => shared.apply('valid', 'DEMO-VESSEL-01', 'NORMAL_OPERATION'), /ACCESS_DENIED/);
});

test('manual HUB and SENSE controls affect only the authorized server simulation', () => {
  const authorize = (session, vessel) => session === 'valid' && vessel === 'DEMO-VESSEL-01';
  const shared = createMc35SharedHealth({
    authorize,
    Scenarios: Mc34Scenarios,
    scenarios: MC34_SCENARIOS,
  });
  assert.equal(shared.toggleGateway('valid', 'DEMO-VESSEL-01').health.hub, false);
  assert.equal(shared.submit('valid', 'DEMO-VESSEL-01', 2).accepted, false);
  assert.equal(shared.toggleGateway('valid', 'DEMO-VESSEL-01').hub.connected, true);
  assert.equal(shared.submit('valid', 'DEMO-VESSEL-01', 2).health.sensor, true);
  assert.equal(shared.toggleSource('valid', 'DEMO-VESSEL-01').health.sensor, false);
  assert.throws(() => shared.toggleSource('valid', 'DEMO-VESSEL-02'), /ACCESS_DENIED/);
  assert.throws(() => shared.submit('valid', 'DEMO-VESSEL-01', -1), /INVALID_VALUE/);
  assert.equal(shared.toggleSource('valid', 'DEMO-VESSEL-01').hub.sourceConnected, true);
  assert.equal(shared.submit('valid', 'DEMO-VESSEL-01', 2).health.sensor, true);
});
