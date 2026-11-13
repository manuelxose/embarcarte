import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc35PilotService } from './mc35-pilot-service.mjs';

test('heartbeat expiration locks, rejects replay and requires explicit recovery', async () => {
  let time = 1000;
  let allowed = true;
  let finish;
  let observed;
  const service = createMc35PilotService({
    now: () => time,
    authorize: (token, vessel) =>
      allowed && token === 'token' && vessel === 'boat'
        ? { session: 'session', vessel, allowed: true }
        : null,
    telemetry: () => ({
      heading: 10,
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
    watchdog: {
      timeoutMs: 1000,
      autoStart: false,
      onTimeout: (identity, state) => {
        observed = { identity, state };
        return new Promise((resolve) => {
          finish = resolve;
        });
      },
    },
  });
  const send = (id, type) => service.command('token', 'boat', { id, type, issuedAt: time });
  assert.equal(send('0', 'prepare').accepted, false);
  assert.equal(service.heartbeat('token', 'boat', 1, time).accepted, true);
  assert.equal(send('1', 'prepare').accepted, true);
  assert.equal(send('2', 'arm').accepted, true);
  time = 2000;
  service.sweepWatchdog();
  await Promise.resolve();
  assert.equal(observed.identity.vessel, 'boat');
  assert.equal(observed.state.mode, 'FAULT_LOCKED');
  assert.equal(service.heartbeat('token', 'boat', 2, time).accepted, false);
  assert.equal(send('3', 'recover').accepted, false);
  finish();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(service.heartbeat('token', 'boat', 1, time).accepted, false);
  assert.equal(service.heartbeat('token', 'boat', 2, 1000).accepted, false);
  assert.equal(service.heartbeat('token', 'boat', 2, time).accepted, true);
  assert.equal(service.read('token', 'boat').mode, 'FAULT_LOCKED');
  assert.equal(send('4', 'recover').accepted, true);
  assert.equal(service.read('token', 'boat').mode, 'DISARMED');
  assert.equal(service.heartbeat('token', 'boat', 3, time + 250).accepted, true);
  assert.equal(service.heartbeat('token', 'boat', 4, time + 251).accepted, false);
  allowed = false;
  assert.throws(() => service.heartbeat('token', 'boat', 4, time), /ACCESS_DENIED/);
  service.sweepWatchdog();
  allowed = true;
  assert.equal(service.read('token', 'boat').mode, 'DISARMED');
  assert.equal(service.read('token', 'boat').health.watchdog, false);
  service.close();
});

test('callback failure remains fail-closed', async () => {
  let time = 0;
  const health = {
    gnss: true,
    headingFresh: true,
    sensor: true,
    hub: true,
    communications: true,
    watchdog: true,
    supervisor: true,
  };
  const service = createMc35PilotService({
    now: () => time,
    authorize: (_, vessel) => ({ session: 's', vessel, allowed: true }),
    telemetry: () => ({ heading: 0, health }),
    watchdog: {
      timeoutMs: 10,
      autoStart: false,
      onTimeout: () => {
        throw new Error('FAIL');
      },
    },
  });
  service.heartbeat('t', 'v', 1, time);
  time = 10;
  service.sweepWatchdog();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(service.heartbeat('t', 'v', 2, time).accepted, false);
  service.close();
});

test('running timer expires only the silent vessel', async () => {
  const health = {
    gnss: true,
    headingFresh: true,
    sensor: true,
    hub: true,
    communications: true,
    watchdog: true,
    supervisor: true,
  };
  const expired = [];
  const service = createMc35PilotService({
    authorize: (_, vessel) => ({ session: 's', vessel, allowed: true }),
    telemetry: () => ({ heading: 0, health }),
    watchdog: { timeoutMs: 120, onTimeout: (identity) => expired.push(identity.vessel) },
  });
  service.heartbeat('t', 'a', 1, Date.now());
  await new Promise((resolve) => setTimeout(resolve, 80));
  service.heartbeat('t', 'b', 1, Date.now());
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.deepEqual(expired, ['a']);
  assert.equal(service.read('t', 'b').health.watchdog, true);
  service.close();
});
