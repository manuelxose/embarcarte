import test from 'node:test';
import assert from 'node:assert/strict';
import { Mc35Pilot } from '../preview/landing/mc35-pilot-model.ts';
import { createMc35PilotService } from './mc35-pilot-service.mjs';
import {
  applyMc35PilotScenario,
  MC35_PILOT_SCENARIOS,
} from '../preview/landing/mc35-pilot-scenarios.ts';

const context = { vessel: 'vessel', session: 'session', now: 100_000, operation: 'scenario' };
function fixture() {
  const pilot = new Mc35Pilot(context.vessel, context.session, 0, () => context.now);
  const health = { ...pilot.health, supervisor: true };
  pilot.updateHealth(health);
  const send = (id, type, extra = {}) =>
    pilot.command({ ...context, id, type, issuedAt: context.now, ...extra });
  assert.equal(send('prepare', 'prepare'), true);
  assert.equal(send('arm', 'arm'), true);
  assert.equal(send('baseline', 'target', { target: 10 }), true);
  return { pilot, health, send };
}

for (const scenario of MC35_PILOT_SCENARIOS) {
  test(`${scenario} produces deterministic state and a valid continuation`, () => {
    const { pilot, health, send } = fixture();
    const result = applyMc35PilotScenario(pilot, scenario, context);
    if (scenario === 'PILOT_NORMAL') {
      assert.equal(result.accepted, true);
      assert.equal(pilot.target, 90);
    } else if (scenario === 'PILOT_RECOVERY') {
      assert.equal(result.accepted, true);
      assert.equal(pilot.mode, 'DISARMED');
    } else if (['PILOT_MANUAL_OVERRIDE', 'PILOT_SOFTWARE_STOP'].includes(scenario)) {
      assert.equal(result.accepted, true);
      assert.equal(result.mode, 'STOPPED');
      assert.equal(send('inhibited', 'target', { target: 70 }), false);
      assert.equal(send('recover', 'recover'), true);
    } else if (result.mode === 'FAULT_LOCKED') {
      assert.ok(result.reason);
      assert.equal(send('inhibited', 'target', { target: 70 }), false);
      assert.equal(send('invalid-recovery', 'recover'), false);
      pilot.updateHealth(health);
      assert.equal(send('still-inhibited', 'target', { target: 70 }), false);
      assert.equal(send('recover', 'recover'), true);
    } else {
      assert.equal(result.accepted, false);
      assert.equal(result.mode, 'SUPERVISED_ACTIVE');
      assert.equal(pilot.target, scenario === 'PILOT_COMMAND_REPLAY' ? 45 : 10);
      assert.equal(send('valid-after-rejection', 'target', { target: 20 }), true);
    }
  });
}

test('scenario refuses invalid starting context and unknown triggers without mutation', () => {
  const { pilot, send } = fixture();
  assert.throws(() => applyMc35PilotScenario(pilot, 'UNKNOWN', context), /UNKNOWN_SCENARIO/);
  assert.equal(pilot.target, 10);
  assert.equal(send('stop', 'stop'), true);
  assert.throws(
    () => applyMc35PilotScenario(pilot, 'PILOT_NORMAL', context),
    /INVALID_SCENARIO_CONTEXT/,
  );
  assert.equal(pilot.mode, 'STOPPED');
});

test('server scenario boundary requires session and active health, blocks replay and recovers', () => {
  let enabled = true;
  const service = createMc35PilotService({
    now: () => context.now,
    authorize: (token, vessel) =>
      enabled && token === 'valid' && vessel === context.vessel
        ? { vessel, session: context.session, allowed: true }
        : null,
    telemetry: () => ({
      heading: 0,
      health: {
        gnss: true,
        headingFresh: true,
        sensor: true,
        hub: true,
        communications: true,
        watchdog: true,
        supervisor: true,
      },
    }),
  });
  const scenario = (token, name, operation) =>
    service.scenario(token, context.vessel, name, operation);
  const command = (id, type) =>
    service.command('valid', context.vessel, { id, type, issuedAt: context.now });
  assert.throws(() => scenario('forged', 'PILOT_GNSS_LOSS', 'op'), /ACCESS_DENIED/);
  assert.throws(() => scenario('valid', 'PILOT_GNSS_LOSS', 'op'), /INVALID_SCENARIO_CONTEXT/);
  assert.equal(command('prepare', 'prepare').accepted, true);
  assert.equal(command('arm', 'arm').accepted, true);
  assert.throws(() => scenario('valid', 'UNKNOWN', 'op'), /INVALID_SCENARIO/);
  const result = scenario('valid', 'PILOT_GNSS_LOSS', 'op');
  assert.equal(result.state.mode, 'FAULT_LOCKED');
  assert.equal(result.state.health.gnss, false);
  assert.equal(command('target', 'target').accepted, false);
  assert.equal(service.read('valid', context.vessel).history.at(-1), 'REJECTED: INHIBITED');
  assert.equal(command('recover', 'recover').accepted, true);
  assert.equal(command('prepare2', 'prepare').accepted, true);
  assert.equal(command('arm2', 'arm').accepted, true);
  assert.throws(() => scenario('valid', 'PILOT_GNSS_LOSS', 'op'), /SCENARIO_REPLAY/);
  assert.equal(service.read('valid', context.vessel).mode, 'SUPERVISED_ACTIVE');
  enabled = false;
  assert.throws(() => scenario('valid', 'PILOT_SOFTWARE_STOP', 'fresh'), /ACCESS_DENIED/);
});
