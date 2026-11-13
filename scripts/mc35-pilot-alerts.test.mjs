import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc35PilotAlerts } from './mc35-pilot-alerts.mjs';

test('pilot alerts isolate sessions, reject duplicate acknowledgement and retain recovery history', () => {
  let allowed = true;
  const alerts = createMc35PilotAlerts({
    authorize: (session, vessel) => allowed && session === 'session' && vessel === 'vessel',
    now: () => 1000,
  });
  const fault = { mode: 'FAULT_LOCKED', reason: 'gnss' };
  const id = alerts.update('session', 'vessel', fault)[0].id;
  assert.equal(alerts.update('session', 'vessel', fault).length, 1);
  assert.throws(() => alerts.read('other', 'vessel'), /ACCESS_DENIED/);
  assert.throws(() => alerts.acknowledge('session', 'other', id), /ACCESS_DENIED/);
  assert.equal(alerts.acknowledge('session', 'vessel', id), true);
  assert.equal(alerts.acknowledge('session', 'vessel', id), false);
  const recovered = alerts.update('session', 'vessel', { mode: 'DISARMED', reason: '' });
  assert.equal(recovered[0].active, false);
  assert.equal(recovered[0].acknowledged, true);
  allowed = false;
  assert.throws(() => alerts.read('session', 'vessel'), /ACCESS_DENIED/);
});

test('binding preserves history for the organization and excludes another tenant', () => {
  const sessions = new Map([
    ['first', null],
    ['second', 'A'],
    ['foreign', 'B'],
  ]);
  const alerts = createMc35PilotAlerts({
    authorize: (session, vessel) => sessions.has(session) && vessel === 'vessel',
    scope: (session) =>
      sessions.get(session) ? `org:${sessions.get(session)}` : `session:${session}`,
    now: () => 1000,
  });
  const id = alerts.update('first', 'vessel', { mode: 'FAULT_LOCKED', reason: 'hub' })[0].id;
  sessions.set('first', 'A');
  alerts.bind('first', 'vessel', 'A');
  sessions.delete('first');
  assert.equal(alerts.read('second', 'vessel')[0].id, id);
  assert.equal(alerts.readForOrganization('A', 'vessel')[0].id, id);
  assert.deepEqual(alerts.read('foreign', 'vessel'), []);
  assert.equal(alerts.acknowledge('foreign', 'vessel', id), false);
});
