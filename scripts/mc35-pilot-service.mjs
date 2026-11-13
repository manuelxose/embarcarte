import { Mc35Pilot } from '../preview/landing/mc35-pilot-model.ts';
import { createMc35Watchdog } from './mc35-watchdog.mjs';
import {
  applyMc35PilotScenario,
  MC35_PILOT_SCENARIOS,
} from '../preview/landing/mc35-pilot-scenarios.ts';

// Callbacks must resolve server-owned authorization and telemetry; request fields are never authority.
export function createMc35PilotService({
  authorize,
  telemetry,
  now = Date.now,
  watchdog: watchdogOptions,
}) {
  if (
    typeof authorize !== 'function' ||
    typeof telemetry !== 'function' ||
    typeof now !== 'function'
  )
    throw new TypeError('INVALID_PILOT_BINDING');
  const sessions = new Map();
  const simulations = new Map();
  const scenarioOperations = new Map();
  const identities = new Map();
  const credentials = new Map();
  const timeoutPending = new Map();
  const watchdog =
    watchdogOptions &&
    createMc35Watchdog({
      now,
      timeoutMs: watchdogOptions.timeoutMs,
      autoStart: watchdogOptions.autoStart,
      validate(key) {
        try {
          const identity = identities.get(key);
          const result = identity && authorize(credentials.get(key), identity.vessel);
          return (
            !!result &&
            result.allowed === true &&
            result.session === identity.session &&
            result.vessel === identity.vessel
          );
        } catch {
          return false;
        }
      },
      onRevoke(key) {
        sessions.delete(key);
        simulations.delete(key);
        scenarioOperations.delete(key);
        identities.delete(key);
        credentials.delete(key);
        timeoutPending.delete(key);
      },
      onExpire(key) {
        const pilot = sessions.get(key);
        if (!pilot) return;
        pilot.updateHealth({ ...pilot.health, communications: false, watchdog: false });
        if (typeof watchdogOptions.onTimeout === 'function') {
          const identity = identities.get(key);
          const state = snapshot(pilot);
          timeoutPending.set(key, true);
          Promise.resolve()
            .then(() => watchdogOptions.onTimeout(identity, state))
            .then(
              () => timeoutPending.delete(key),
              () => {},
            );
        }
      },
    });
  function resolve(credential, vessel) {
    const identity = authorize(credential, vessel);
    if (
      !identity ||
      typeof identity.session !== 'string' ||
      !identity.session ||
      identity.vessel !== vessel ||
      identity.allowed !== true
    )
      throw new Error('ACCESS_DENIED');
    const sample = telemetry(identity);
    if (
      !sample ||
      !sample.health ||
      typeof sample.heading !== 'number' ||
      !Number.isFinite(sample.heading) ||
      sample.heading < 0 ||
      sample.heading >= 360
    )
      throw new Error('TELEMETRY_UNAVAILABLE');
    const key = JSON.stringify([identity.session, vessel]);
    identities.set(key, { session: identity.session, vessel });
    credentials.set(key, credential);
    let pilot = sessions.get(key);
    if (!pilot) {
      pilot = new Mc35Pilot(vessel, identity.session, sample.heading, now);
      sessions.set(key, pilot);
    }
    const simulation = simulations.get(key);
    const health = { ...sample.health };
    if (watchdog && (!watchdog.healthy(key) || timeoutPending.has(key))) {
      health.communications = false;
      health.watchdog = false;
    }
    if (simulation) {
      health.supervisor = health.supervisor === true && simulation.supervisor;
      if (simulation.fault) health[simulation.fault] = false;
    }
    pilot.updateHealth(health);
    return { pilot, identity, key };
  }
  function snapshot(pilot) {
    return {
      vessel: pilot.vessel,
      mode: pilot.mode,
      heading: pilot.heading,
      target: pilot.target,
      health: { ...pilot.health },
      reason: pilot.reason,
      history: [...pilot.history],
    };
  }
  return {
    heartbeat(credential, vessel, sequence, issuedAt) {
      if (!watchdog) throw new Error('WATCHDOG_UNAVAILABLE');
      const { key } = resolve(credential, vessel);
      if (timeoutPending.has(key)) return { accepted: false };
      const accepted = watchdog.heartbeat(key, sequence, issuedAt);
      return { accepted, state: snapshot(resolve(credential, vessel).pilot) };
    },
    sweepWatchdog() {
      watchdog?.sweep();
    },
    close() {
      watchdog?.close();
    },
    setSimulation(credential, vessel, settings) {
      const { key } = resolve(credential, vessel);
      const faults = ['', 'gnss', 'headingFresh', 'sensor', 'hub', 'communications', 'watchdog'];
      if (!settings || typeof settings.supervisor !== 'boolean' || !faults.includes(settings.fault))
        throw new Error('INVALID_SCENARIO');
      simulations.set(key, { supervisor: settings.supervisor, fault: settings.fault });
      return snapshot(resolve(credential, vessel).pilot);
    },
    read(credential, vessel) {
      return snapshot(resolve(credential, vessel).pilot);
    },
    restoreStop(credential, vessel, mode, reason) {
      const { pilot } = resolve(credential, vessel);
      pilot.restoreStop(mode, reason);
      return snapshot(pilot);
    },
    canRecover(credential, vessel, request) {
      const { pilot, identity } = resolve(credential, vessel);
      if (
        !request ||
        (request.vessel !== undefined && request.vessel !== vessel) ||
        (request.session !== undefined && request.session !== identity.session)
      )
        return false;
      return pilot.canRecover({ ...request, vessel, session: identity.session });
    },
    command(credential, vessel, request) {
      const { pilot, identity } = resolve(credential, vessel);
      if (
        !request ||
        (request.vessel !== undefined && request.vessel !== vessel) ||
        (request.session !== undefined && request.session !== identity.session)
      )
        return { accepted: false, state: snapshot(pilot) };
      const accepted = pilot.command({ ...request, vessel, session: identity.session });
      return { accepted, state: snapshot(pilot) };
    },
    advance(credential, vessel) {
      const { pilot } = resolve(credential, vessel);
      pilot.tick();
      return snapshot(pilot);
    },
    scenario(credential, vessel, scenario, operation) {
      const { pilot, identity, key } = resolve(credential, vessel);
      if (
        !MC35_PILOT_SCENARIOS.includes(scenario) ||
        typeof operation !== 'string' ||
        !operation.trim() ||
        operation.length > 128
      )
        throw new Error('INVALID_SCENARIO');
      let operations = scenarioOperations.get(key);
      if (operations?.has(operation)) throw new Error('SCENARIO_REPLAY');
      const result = applyMc35PilotScenario(pilot, scenario, {
        vessel,
        session: identity.session,
        now: now(),
        operation: `scenario:${operation}`,
      });
      if (!operations) scenarioOperations.set(key, (operations = new Set()));
      operations.add(operation);
      return { result, state: snapshot(pilot) };
    },
  };
}
