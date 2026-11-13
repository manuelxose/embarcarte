// Server-owned MC34 deterministic simulation; synthetic data only.
export function createMc35SharedHealth({
  authorize,
  Scenarios,
  scenarios,
  start = Date.parse('2026-01-01T12:00:00.000Z'),
}) {
  if (
    typeof authorize !== 'function' ||
    typeof Scenarios !== 'function' ||
    !Array.isArray(scenarios) ||
    !Number.isFinite(start)
  )
    throw new TypeError('INVALID_BINDING');
  const simulations = new Map();
  function resolve(session, vessel) {
    if (authorize(session, vessel) !== true) throw new Error('ACCESS_DENIED');
    for (const stored of simulations.keys()) {
      const [oldSession, oldVessel] = JSON.parse(stored);
      if (authorize(oldSession, oldVessel) !== true) simulations.delete(stored);
    }
    const key = JSON.stringify([session, vessel]);
    let simulation = simulations.get(key);
    if (!simulation) {
      if (simulations.size >= 1024) throw new Error('SESSION_LIMIT');
      simulation = new Scenarios(vessel, session, start);
      simulations.set(key, simulation);
    }
    return simulation;
  }
  function snapshot(simulation) {
    const hub = simulation.hub.read();
    return {
      vessel: simulation.identity.vessel,
      scenario: simulation.scenario,
      hub: {
        connected: hub.gatewayConnected,
        sourceConnected: hub.sourceConnected,
        status: hub.status,
      },
      health: { hub: hub.gatewayConnected, sensor: hub.sourceConnected && hub.status === 'normal' },
      watch: {
        connected: simulation.watch.connected,
        status: simulation.watch.status(simulation.time),
        alerts: simulation.watch.alerts,
      },
    };
  }
  return {
    read(session, vessel) {
      return snapshot(resolve(session, vessel));
    },
    apply(session, vessel, scenario) {
      const simulation = resolve(session, vessel);
      if (!scenarios.includes(scenario)) throw new Error('INVALID_SCENARIO');
      simulation.apply(scenario);
      return snapshot(simulation);
    },
    toggleGateway(session, vessel) {
      const simulation = resolve(session, vessel);
      if (simulation.hub.read().gatewayConnected) simulation.hub.disconnectGateway();
      else simulation.hub.connectGateway();
      return snapshot(simulation);
    },
    toggleSource(session, vessel) {
      const simulation = resolve(session, vessel);
      if (simulation.hub.read().sourceConnected) simulation.hub.disconnectSource();
      else simulation.hub.connectSource();
      return snapshot(simulation);
    },
    // Invoke only after server-side MC32 admission; callers must never trust a client claim.
    submit(session, vessel, value) {
      const simulation = resolve(session, vessel);
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        throw new Error('INVALID_VALUE');
      const accepted = simulation.submit(value);
      return { ...snapshot(simulation), accepted };
    },
  };
}
