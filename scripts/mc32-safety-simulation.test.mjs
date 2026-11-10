import { test } from 'node:test';
import assert from 'node:assert/strict';

// This model has no I/O or actuator interface; its decisions are simulation results only.
const healthy = () => ({
  application: true,
  communications: true,
  gnss: true,
  observationsFresh: true,
  observationsConsistent: true,
  watchdog: true,
  hardwarePrerequisites: true,
});

function step(latched, health, request) {
  const healthyInputs = Object.keys(healthy()).every((key) => health?.[key] === true);
  const authorized = request?.authorized === true;
  const valid = ['command', 'recover', 'manual-override', 'software-stop'].includes(request?.type);
  const fault =
    !healthyInputs ||
    !authorized ||
    !valid ||
    request.type === 'manual-override' ||
    request.type === 'software-stop';
  if (fault) return { latched: true, simulatedCommandAllowed: false };
  if (request.type === 'recover') return { latched: false, simulatedCommandAllowed: false };
  return { latched, simulatedCommandAllowed: !latched && request.type === 'command' };
}

const command = { type: 'command', authorized: true };
const recover = { type: 'recover', authorized: true };

test('healthy simulated command requires explicit recovery after startup', () => {
  assert.equal(step(true, healthy(), command).simulatedCommandAllowed, false);
  const recovered = step(true, healthy(), recover);
  assert.deepEqual(recovered, { latched: false, simulatedCommandAllowed: false });
  assert.equal(step(recovered.latched, healthy(), command).simulatedCommandAllowed, true);
});

for (const [name, key] of [
  ['application crash', 'application'],
  ['communications loss', 'communications'],
  ['GNSS loss', 'gnss'],
  ['stale observations', 'observationsFresh'],
  ['inconsistent observations', 'observationsConsistent'],
  ['watchdog timeout', 'watchdog'],
  ['missing hardware safety prerequisites', 'hardwarePrerequisites'],
]) {
  test(`${name} inhibits commands and latches until healthy recovery`, () => {
    const failed = { ...healthy(), [key]: false };
    assert.deepEqual(step(false, failed, command), {
      latched: true,
      simulatedCommandAllowed: false,
    });
    assert.equal(step(true, failed, recover).latched, true);
    assert.equal(step(true, healthy(), command).simulatedCommandAllowed, false);
    assert.equal(step(true, healthy(), recover).latched, false);
  });
}

for (const [name, request] of [
  ['invalid command', { type: 'unknown', authorized: true }],
  ['unauthorized command', { type: 'command', authorized: false }],
  ['manual override', { type: 'manual-override', authorized: true }],
  ['software emergency stop', { type: 'software-stop', authorized: true }],
  ['missing request', undefined],
]) {
  test(`${name} inhibits and latches the simulation`, () => {
    assert.deepEqual(step(false, healthy(), request), {
      latched: true,
      simulatedCommandAllowed: false,
    });
  });
}

test('unexpected restart starts latched even after a previously healthy state', () => {
  assert.equal(step(false, healthy(), command).simulatedCommandAllowed, true);
  const restarted = true;
  assert.equal(step(restarted, healthy(), command).simulatedCommandAllowed, false);
});

test('missing or non-boolean model inputs fail closed', () => {
  assert.equal(step(false, { ...healthy(), watchdog: 1 }, command).latched, true);
  assert.equal(step(false, undefined, command).latched, true);
  assert.equal(step(false, healthy(), { type: 'recover', authorized: 'true' }).latched, true);
});
