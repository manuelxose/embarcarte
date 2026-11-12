import { Mc34Scenarios } from './mc34-scenarios';

/** Local diagnostic only: this does not authenticate either vessel. */
export function testMc34Isolation(simulation: Mc34Scenarios): {
  rejected: boolean;
  reason: string | null;
  unchanged: boolean;
} {
  const source = simulation.hub.read().latest;
  if (!source) return { rejected: false, reason: 'NO_SOURCE_OBSERVATION', unchanged: true };
  const other = new Mc34Scenarios(
    `${simulation.identity.vessel}-LOCAL-OTHER`,
    'LOCAL-SIMULATED-SESSION',
    simulation.time,
  );
  const before = {
    latest: other.hub.read().latest,
    measurement: other.watch.measurement,
    alerts: other.watch.alerts,
  };
  const accepted = other.hub.submit(source);
  if (accepted) other.watch.ingest(source, other.identity, other.time);
  const after = {
    latest: other.hub.read().latest,
    measurement: other.watch.measurement,
    alerts: other.watch.alerts,
  };
  return {
    rejected: !accepted,
    reason: other.hub.read().error,
    unchanged: JSON.stringify(before) === JSON.stringify(after),
  };
}
