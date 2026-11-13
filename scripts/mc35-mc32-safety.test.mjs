import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createMc35Mc32Safety } from './mc35-mc32-safety.mjs';

test('actual MC32 safety events latch and reject unhealthy recovery', async () => {
  let healthy = true;
  let permitted = true;
  const pin = JSON.parse(await readFile('scripts/mc32-contract-pin.json', 'utf8'));
  await assert.rejects(
    createMc35Mc32Safety({
      marine: resolve(process.env.MC32_OPEN_MARINE_PATH ?? '../open-marine-mc32'),
      contractHash: '0'.repeat(64),
      state: () => ({ health: {} }),
    }),
    /INCOMPATIBLE_CONTRACT_FINGERPRINT/,
  );
  const bridge = await createMc35Mc32Safety({
    marine: resolve(process.env.MC32_OPEN_MARINE_PATH ?? '../open-marine-mc32'),
    contractHash: pin.sha256,
    now: () => 1000000,
    state: () => ({ health: { gnss: healthy, hub: true, supervisor: true } }),
    valid: (session, vessel) => permitted && session === 'session-a' && vessel === 'vessel-a',
  });
  assert.equal(bridge.transition('session-a', 'vessel-a', 'stop').simulatedStop, true);
  healthy = false;
  assert.throws(() => bridge.transition('session-a', 'vessel-a', 'reset'), /MC32_RESET_REJECTED/);
  healthy = true;
  assert.equal(bridge.transition('session-a', 'vessel-a', 'reset').simulatedStop, false);
  assert.throws(() => bridge.transition('session-a', 'vessel-b', 'stop'), /ACCESS_DENIED/);
  permitted = false;
  assert.throws(() => bridge.transition('session-a', 'vessel-a', 'stop'), /ACCESS_DENIED/);
  assert.throws(() => bridge.transition('session-a', 'vessel-a', 'physical'), /UNSUPPORTED_ACTION/);
});

test('expired MC32 simulation credentials fail closed and a new session can recover', async () => {
  let now = 1_000_000;
  const pin = JSON.parse(await readFile('scripts/mc32-contract-pin.json', 'utf8'));
  const bridge = await createMc35Mc32Safety({
    marine: resolve(process.env.MC32_OPEN_MARINE_PATH ?? '../open-marine-mc32'),
    contractHash: pin.sha256,
    now: () => now,
    state: () => ({ health: { gnss: true, hub: true, supervisor: true } }),
    valid: (session, vessel) => ['old', 'new'].includes(session) && vessel === 'vessel-a',
  });
  assert.equal(bridge.transition('old', 'vessel-a', 'stop').simulatedStop, true);
  now += 1_800_001;
  assert.throws(() => bridge.transition('old', 'vessel-a', 'reset'), /MC32_OBSERVATION_REJECTED/);
  assert.equal(bridge.transition('new', 'vessel-a', 'stop').simulatedStop, true);
  assert.equal(bridge.transition('new', 'vessel-a', 'reset').simulatedStop, false);
});
