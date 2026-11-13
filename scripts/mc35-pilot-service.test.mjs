import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc35PilotService } from './mc35-pilot-service.mjs';

test('server boundary resolves identity and health independently of command fields', () => {
  let allowed = true;
  let health = {
    gnss: true,
    headingFresh: true,
    sensor: true,
    hub: true,
    communications: true,
    watchdog: true,
    supervisor: true,
  };
  const service = createMc35PilotService({
    now: () => 1_000,
    authorize: (token, vessel) =>
      allowed && token === 'valid' && vessel === 'boat'
        ? { session: 'server-session', vessel, allowed: true }
        : null,
    telemetry: () => ({ heading: 10, health }),
  });
  const send = (id, type, fields = {}) =>
    service.command('valid', 'boat', { id, type, issuedAt: 1_000, ...fields });
  assert.throws(() => service.read('forged', 'boat'), /ACCESS_DENIED/);
  assert.throws(() => service.read('valid', 'other'), /ACCESS_DENIED/);
  assert.equal(send('1', 'prepare').accepted, true);
  assert.equal(send('2', 'arm').accepted, true);
  assert.equal(
    send('3', 'target', { target: 40, session: 'forged', vessel: 'other' }).accepted,
    false,
  );
  assert.equal(send('3', 'target', { target: 40 }).accepted, true);
  assert.equal(send('3', 'target', { target: 90 }).accepted, false);
  assert.equal(service.read('valid', 'boat').target, 40);
  health = { ...health, communications: false };
  assert.equal(send('4', 'target', { target: 50 }).accepted, false);
  assert.equal(service.read('valid', 'boat').mode, 'FAULT_LOCKED');
  assert.equal(
    service.canRecover('valid', 'boat', { id: '5', type: 'recover', issuedAt: 1000 }),
    false,
  );
  health = { ...health, communications: true };
  assert.equal(
    service.canRecover('valid', 'boat', { id: '5', type: 'recover', issuedAt: 1000 }),
    true,
  );
  assert.equal(
    service.canRecover('valid', 'boat', { id: '3', type: 'recover', issuedAt: 1000 }),
    false,
  );
  assert.equal(send('5', 'recover').accepted, true);
  allowed = false;
  assert.throws(() => service.read('valid', 'boat'), /ACCESS_DENIED/);
  allowed = true;
  assert.equal(service.read('valid', 'boat').mode, 'DISARMED');
  assert.equal(service.restoreStop('valid', 'boat', 'FAULT_LOCKED', 'hub').mode, 'FAULT_LOCKED');
  assert.equal(send('restore-prepare', 'prepare').accepted, false);
  assert.equal(send('restore-recover', 'recover').accepted, true);
  assert.equal(
    service.setSimulation('valid', 'boat', { supervisor: false, fault: '' }).health.supervisor,
    false,
  );
  assert.equal(send('6', 'prepare').accepted, false);
  assert.equal(
    service.setSimulation('valid', 'boat', { supervisor: true, fault: '' }).health.supervisor,
    true,
  );
  assert.equal(send('7', 'prepare').accepted, true);
  assert.equal(
    service.setSimulation('valid', 'boat', { supervisor: true, fault: 'gnss' }).mode,
    'FAULT_LOCKED',
  );
  assert.throws(
    () => service.setSimulation('valid', 'boat', { supervisor: true, fault: 'unknown' }),
    /INVALID_SCENARIO/,
  );
  health = {};
  assert.equal(send('8', 'recover').accepted, false);
});
