import { Mc33State } from './mc33-state';
import type { Scenario } from './mc33-state';

const scenarios: readonly Scenario[] = [
  'NORMAL_OPERATION',
  'GNSS_LOSS',
  'GNSS_RECOVERY',
  'AIS_STALE',
  'AIS_TARGET_LOST',
  'WEATHER_EXPIRED',
  'WEATHER_UNAVAILABLE',
  'OFFLINE_MODE',
  'NETWORK_RECOVERY',
  'INVALID_OBSERVATION',
  'UNAUTHORIZED_SOURCE',
  'INCOMPATIBLE_CONTRACT',
];
type Entry = { state: Mc33State; snapshot: any; scenario: Scenario };

/** Server-owned simulation; install only a snapshot created and admitted by the server. */
export class Mc35NavigationHealth {
  private readonly entries = new Map<string, Entry>();
  private readonly authorize: (session: string, vessel: string) => boolean;
  constructor(authorize: (session: string, vessel: string) => boolean) {
    this.authorize = authorize;
  }
  private key(session: string, vessel: string): string {
    if (!this.authorize(session, vessel)) throw new Error('ACCESS_DENIED');
    return JSON.stringify([session, vessel]);
  }
  private entry(session: string, vessel: string): Entry {
    const entry = this.entries.get(this.key(session, vessel));
    if (!entry) throw new Error('NAVIGATION_UNAVAILABLE');
    return entry;
  }
  install(session: string, vessel: string, snapshot: unknown): void {
    const key = this.key(session, vessel);
    for (const stored of this.entries.keys()) {
      const [oldSession, oldVessel] = JSON.parse(stored) as [string, string];
      if (!this.authorize(oldSession, oldVessel)) this.entries.delete(stored);
    }
    if (!this.entries.has(key) && this.entries.size >= 1024) throw new Error('SESSION_LIMIT');
    const value = snapshot as { position?: { session?: unknown } } | null;
    if (value?.position?.session !== session) throw new Error('INVALID_SNAPSHOT');
    const state = new Mc33State(vessel);
    if (!state.acceptSnapshot(snapshot)) throw new Error('INVALID_SNAPSHOT');
    this.entries.set(key, {
      state,
      snapshot: structuredClone(snapshot),
      scenario: 'NORMAL_OPERATION',
    });
  }
  read(
    session: string,
    vessel: string,
  ): { gnss: boolean; headingFresh: boolean; positionStatus: string; scenario: Scenario } {
    const { state, snapshot, scenario } = this.entry(session, vessel);
    const now = Date.parse(state.clock);
    const observed = Date.parse(snapshot.motion.data.heading.observedAt);
    const headingFresh =
      state.motionVerified &&
      !state.offline &&
      Number.isFinite(now) &&
      Number.isFinite(observed) &&
      observed <= now &&
      now - observed <= 60_000;
    const gnss =
      state.positionStatus === 'CURRENT' &&
      state.position !== null &&
      !state.offline &&
      Number.isFinite(now) &&
      now - Date.parse(state.position.timestamp) >= 0 &&
      now - Date.parse(state.position.timestamp) <= 60_000;
    return { gnss, headingFresh, positionStatus: state.positionStatus, scenario };
  }
  apply(
    session: string,
    vessel: string,
    scenario: Scenario,
  ): ReturnType<Mc35NavigationHealth['read']> {
    const entry = this.entry(session, vessel);
    if (!scenarios.includes(scenario)) throw new Error('INVALID_SCENARIO');
    if (['NORMAL_OPERATION', 'GNSS_RECOVERY', 'NETWORK_RECOVERY'].includes(scenario)) {
      const recovered = new Mc33State(vessel);
      if (!recovered.acceptSnapshot(entry.snapshot)) throw new Error('INVALID_SNAPSHOT');
      entry.state = recovered;
    } else entry.state.setScenario(scenario);
    entry.scenario = scenario;
    return this.read(session, vessel);
  }
}
