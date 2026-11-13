import test from 'node:test';
import assert from 'node:assert/strict';
import { Mc35Pilot } from '../preview/landing/mc35-pilot-model.ts';

function fixture() {
  let sequence = 0;
  const pilot = new Mc35Pilot('vessel', 'session', 350, () => 100_000);
  const send = (type, extra = {}) =>
    pilot.command({
      id: `id-${++sequence}`,
      vessel: 'vessel',
      session: 'session',
      issuedAt: 100_000,
      type,
      ...extra,
    });
  const healthy = { ...pilot.health, supervisor: true };
  return { pilot, send, healthy };
}
function activate(f) {
  f.pilot.updateHealth(f.healthy);
  assert.equal(f.send('prepare'), true);
  assert.equal(f.send('arm'), true);
}

test('supervised simulation moves towards valid target and inhibits after stop', () => {
  const f = fixture();
  assert.equal(f.send('prepare'), false);
  activate(f);
  assert.equal(f.send('target', { target: 10 }), true);
  f.pilot.tick();
  assert.equal(f.pilot.heading, 355);
  assert.equal(f.send('stop'), true);
  assert.equal(f.send('target', { target: 20 }), false);
  f.pilot.tick();
  assert.equal(f.pilot.heading, 355);
  assert.equal(f.send('recover'), true);
  assert.equal(f.pilot.mode, 'DISARMED');
});

for (const fault of [
  'gnss',
  'headingFresh',
  'sensor',
  'hub',
  'communications',
  'watchdog',
  'supervisor',
]) {
  test(`${fault} latches and requires healthy recovery`, () => {
    const f = fixture();
    activate(f);
    f.pilot.updateHealth({ ...f.healthy, [fault]: false });
    assert.equal(f.pilot.mode, 'FAULT_LOCKED');
    assert.equal(f.send('target', { target: 1 }), false);
    assert.equal(f.send('recover'), false);
    f.pilot.updateHealth(f.healthy);
    assert.equal(f.send('target', { target: 1 }), false);
    assert.equal(f.send('recover'), true);
    activate(f);
    assert.equal(f.send('target', { target: 1 }), true);
  });
}

test('invalid identities, replay, stale commands, bad heading and physical actuation are rejected without steering', () => {
  const f = fixture();
  activate(f);
  assert.equal(f.send('target', { vessel: 'other', target: 10 }), false);
  assert.equal(f.send('target', { session: 'other', target: 10 }), false);
  assert.equal(f.send('target', { issuedAt: 69_999, target: 10 }), false);
  assert.equal(f.send('target', { issuedAt: 100_251, target: 10 }), false);
  assert.equal(f.send('target', { target: 360 }), false);
  assert.equal(f.send('physical-actuation'), false);
  assert.equal(f.send('target', { id: 'replay', target: 10 }), true);
  assert.equal(f.send('target', { id: 'replay', target: 20 }), false);
  assert.equal(f.pilot.target, 10);
  assert.equal(f.pilot.heading, 350);
  assert.equal(f.send('override'), true);
  assert.equal(f.pilot.mode, 'STOPPED');
  assert.equal(f.send('disarm'), false);
  assert.equal(f.send('recover'), true);
});
