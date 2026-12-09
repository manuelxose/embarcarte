// In-process synthetic MC-32 safety contract; this has no hardware transport.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { readFile, readdir, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createSimulationClient } from './mc32-simulation-client.mjs';
import { assertContractFingerprint } from './mc32-contract-pin.mjs';

const pin = {
  'sim/authenticated-simulation.js':
    'a3687b7e721b558f5a8acb745aa0d7cf040f8f8c8dc947529d73a71737fb8c9f',
  'sim/sim-world.js': 'd9203eccb8229638c867c50529d73232f5716bef24d84030eb3caea6594a87f4',
  'control/angle-utils.js': '1c8c7883d22540fdd99d4215e55624423c92a0fa810e85cef74ce0e081c0029a',
};

export async function createMc35Mc32Safety({
  marine,
  contractHash,
  now = Date.now,
  state,
  valid = () => true,
}) {
  if (typeof state !== 'function' || typeof now !== 'function' || typeof valid !== 'function')
    throw new TypeError('INVALID_BINDING');
  assertContractFingerprint(marine, contractHash);
  const dist = resolve(marine, 'marine-autopilot-engine/dist');
  for (const [file, expected] of Object.entries(pin)) {
    const bytes = await readFile(resolve(dist, file));
    if (createHash('sha256').update(bytes).digest('hex') !== expected)
      throw new Error('INCOMPATIBLE_MC32_SIMULATOR');
  }
  const contractDist = resolve(marine, 'marine-data-contract/dist');
  const hash = createHash('sha256');
  for (const file of (await readdir(contractDist)).filter((name) => name.endsWith('.js')).sort()) {
    hash.update(`${file}:`);
    hash.update(await readFile(resolve(contractDist, file)));
  }
  if (hash.digest('hex') !== '7aca3f21ee3c8f1c9beec50ea9a3ddf6ffad11d65df135823181e3ac7e708e14')
    throw new Error('INCOMPATIBLE_MC32_DISTRIBUTION');
  const engineFile = resolve(dist, 'sim/authenticated-simulation.js');
  if (
    (await realpath(createRequire(engineFile).resolve('@omi/marine-data-contract'))) !==
    (await realpath(resolve(contractDist, 'index.js')))
  )
    throw new Error('INCOMPATIBLE_MC32_RESOLUTION');
  const { AuthenticatedSimulation } = await import(pathToFileURL(engineFile).href);
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js')).href
  );
  const contexts = new Map();
  function context(session, vessel) {
    if (!valid(session, vessel)) throw new Error('ACCESS_DENIED');
    for (const [key, entry] of contexts)
      if (!valid(entry.session, entry.vessel)) contexts.delete(key);
    const id = JSON.stringify([session, vessel]);
    let entry = contexts.get(id);
    if (entry) return entry;
    if (contexts.size >= 1024) throw new Error('SESSION_LIMIT');
    const key = randomBytes(32);
    const actions = ['observe', 'safety-stop', 'reset'];
    const healthy = () => {
      const current = state(session, vessel);
      return current && Object.values(current.health).every((value) => value === true);
    };
    const simulator = new AuthenticatedSimulation(
      new Map([
        [
          'operator',
          {
            key,
            actions,
            expiresAt: now() + 1_800_000,
          },
        ],
      ]),
      { latitude: 0, longitude: 0 },
      now,
      healthy,
      healthy,
    );
    const client = createSimulationClient({
      deviceId: simulator.deviceId,
      epoch: simulator.epoch,
      allowedCapabilities: actions,
      responseVersion: contract.MC32_SIMULATION_VERSION,
      execute: simulator.executeContract.bind(simulator),
      openSession: simulator.openSession.bind(simulator),
      executeSafety: simulator.executeSafetyContract.bind(simulator),
      validateResponse: contract.validateMc32Response,
      validateSession: contract.validateMc32Session,
      validateSafetyEvent: contract.validateMc32SafetyEvent,
      now,
    });
    entry = { key, simulator, client, session, vessel };
    contexts.set(id, entry);
    return entry;
  }
  function signed(entry, action) {
    const body = JSON.stringify({
      version: 1,
      deviceId: entry.simulator.deviceId,
      epoch: entry.simulator.epoch,
      scope: 'isolated-simulator',
      issuedAt: now(),
      nonce: randomBytes(16).toString('hex'),
      latitude: 0,
      longitude: 0,
      action,
    });
    const mac = createHmac('sha256', entry.key).update('operator\0').update(body);
    if (action !== 'observe') mac.update('\0').update(entry.client.sessionId());
    return { body, signature: mac.digest() };
  }
  function send(entry, action) {
    const request = signed(entry, action);
    return entry.client.requestSafety('operator', request.body, request.signature);
  }
  return {
    transition(session, vessel, action) {
      if (!['stop', 'reset'].includes(action)) throw new Error('UNSUPPORTED_ACTION');
      const entry = context(session, vessel);
      const observe = signed(entry, 'observe');
      const current = entry.client.request('operator', observe.body, observe.signature);
      if (!current.ok) throw new Error('MC32_OBSERVATION_REJECTED');
      if (!entry.client.safetyState()) {
        const stopped = send(entry, 'safety-stop');
        if (!stopped.response.ok || stopped.event?.simulatedStop !== true)
          throw new Error('MC32_STOP_REJECTED');
      }
      if (action === 'stop') return { contract: 'MC32', simulatedStop: true };
      const reset = send(entry, 'reset');
      if (!reset.response.ok || reset.event?.simulatedStop !== false)
        throw new Error('MC32_RESET_REJECTED');
      return { contract: 'MC32', simulatedStop: false };
    },
  };
}
