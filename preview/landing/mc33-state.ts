// Synthetic fixtures only: position, AIS and forecast are not MC-32 observation kinds.
import { admitAis, admitForecast } from './mc33-validation';
import type { DemoContext, DemoState } from './mc33-validation';
export type Scenario =
  | 'NORMAL_OPERATION'
  | 'GNSS_LOSS'
  | 'GNSS_RECOVERY'
  | 'AIS_STALE'
  | 'AIS_TARGET_LOST'
  | 'WEATHER_EXPIRED'
  | 'WEATHER_UNAVAILABLE'
  | 'OFFLINE_MODE'
  | 'NETWORK_RECOVERY'
  | 'INVALID_OBSERVATION'
  | 'UNAUTHORIZED_SOURCE'
  | 'INCOMPATIBLE_CONTRACT';
export type Position = {
  lat: number;
  lon: number;
  heading: number | null;
  speed: number | null;
  timestamp: string;
  source: string;
};
export type Target = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  course: number | null;
  speed: number | null;
  observedAt: string;
  source: string;
  status: 'current' | 'stale' | 'lost';
};
export type Forecast = {
  area: string;
  source: string;
  issuedAt: string;
  validUntil: string;
  periods: { validAt: string; windSpeed: number; windDirection: number; unit: 'kn' }[];
};

const time = '2026-01-01T12:00:00.000Z';
const position: Position = {
  lat: 42.24,
  lon: -8.72,
  heading: null,
  speed: null,
  timestamp: '2026-01-01T11:59:59.000Z',
  source: 'SIM-GNSS',
};
const targets: Target[] = [
  {
    id: 'SIM-101',
    name: 'Demo 101',
    latitude: 42.25,
    longitude: -8.7,
    course: 210,
    speed: 4.2,
    observedAt: time,
    source: 'SIM-AIS',
    status: 'current',
  },
];
const forecast: Forecast = {
  area: 'Demo area / Zona demo',
  source: 'SIM-WEATHER',
  issuedAt: '2026-01-01T11:59:59.000Z',
  validUntil: '2026-01-02T00:00:00.000Z',
  periods: [0, 3, 6, 9].map((hour) => ({
    validAt: `2026-01-01T${String(12 + hour).padStart(2, '0')}:00:00.000Z`,
    windSpeed: 8 + hour,
    windDirection: 270,
    unit: 'kn',
  })),
};

export class Mc33State {
  readonly vessel: string;
  clock = time;
  scenario: Scenario = 'NORMAL_OPERATION';
  position: Position | null = { ...position };
  positionStatus: 'CURRENT' | 'STALE' | 'UNAVAILABLE' = 'CURRENT';
  targets: Target[] = [];
  forecast: Forecast | null = null;
  weatherStatus: 'current' | 'stale' | 'unavailable' = 'current';
  selectedId: string | null = null;
  offline = false;
  cached = false;
  lastRejection: string | null = null;
  motionVerified = false;
  sessionReady = false;
  private session = 'DEMO-LOCAL';
  private device = 'DEMO-DEVICE';
  get sessionLabel(): string {
    return this.sessionReady ? this.session.slice(0, 8) : '—';
  }
  get demoSession(): string {
    return this.session;
  }
  private motion: { heading: number; speed: number } | null = null;
  private lastPositionAt = Date.parse(position.timestamp);
  private ledger: DemoState = { events: {}, latest: {} };
  private baselineTargets: Target[] = [];
  private baselineForecast: Forecast | null = null;
  clearMotion(): void {
    this.motion = null;
    this.motionVerified = false;
    if (this.position) this.position = { ...this.position, heading: null, speed: null };
  }
  acceptMotion(input: unknown): boolean {
    const sample = input as {
      heading?: { value?: unknown; unit?: unknown; observedAt?: unknown };
      speed?: { value?: unknown; unit?: unknown; observedAt?: unknown };
      provenance?: {
        version?: unknown;
        deviceId?: unknown;
        sourceId?: unknown;
        capabilities?: unknown;
      };
    } | null;
    const heading = sample?.heading?.value;
    const speed = sample?.speed?.value;
    if (
      sample?.provenance?.version !== '1.0' ||
      sample.provenance.deviceId !== this.vessel ||
      sample.provenance.sourceId !== 'mc33-synthetic-motion' ||
      !Array.isArray(sample.provenance.capabilities) ||
      !sample.provenance.capabilities.includes('heading') ||
      !sample.provenance.capabilities.includes('speed') ||
      ![sample.heading?.observedAt, sample.speed?.observedAt].every((stamp) => {
        if (typeof stamp !== 'string') return false;
        const observed = Date.parse(stamp);
        const now = Date.parse(this.clock);
        return Number.isFinite(observed) && observed <= now && now - observed <= 60_000;
      }) ||
      sample.heading?.unit !== 'deg' ||
      sample.speed?.unit !== 'kn' ||
      typeof heading !== 'number' ||
      !Number.isFinite(heading) ||
      heading < 0 ||
      heading >= 360 ||
      typeof speed !== 'number' ||
      !Number.isFinite(speed) ||
      speed < 0
    )
      return false;
    this.motion = { heading, speed };
    this.motionVerified = true;
    if (this.position) this.position = { ...this.position, heading, speed };
    return true;
  }
  private context(source: string): DemoContext {
    return {
      vessel: this.vessel,
      device: this.device,
      session: this.session,
      source,
      capabilities: ['ais', 'weather'],
      now: Date.parse(this.clock),
    };
  }

  acceptAis(input: unknown): boolean {
    const result = admitAis(input, this.context('SIM-AIS'), this.ledger);
    if (!result.accepted) {
      this.lastRejection = result.reason;
      return false;
    }
    const event = input as {
      timestamp: string;
      data: {
        targetId: string;
        latitude: number;
        longitude: number;
        course: number | null;
        speed: number | null;
      };
    };
    const data = event.data;
    this.ledger = result.state;
    const target: Target = {
      id: data.targetId,
      name: data.targetId,
      latitude: data.latitude,
      longitude: data.longitude,
      course: data.course,
      speed: data.speed,
      observedAt: event.timestamp,
      source: 'SIM-AIS',
      status: 'current',
    };
    this.targets = [...this.targets.filter((item) => item.id !== target.id), target];
    this.lastRejection = null;
    return true;
  }

  acceptForecast(input: unknown): boolean {
    const result = admitForecast(input, this.context('SIM-WEATHER'), this.ledger);
    if (!result.accepted) {
      this.lastRejection = result.reason;
      return false;
    }
    const event = input as {
      data: { area: string; issuedAt: string; validUntil: string; periods: Forecast['periods'] };
    };
    this.ledger = result.state;
    this.forecast = { ...structuredClone(event.data), source: 'SIM-WEATHER' };
    this.weatherStatus = 'current';
    this.lastRejection = null;
    return true;
  }

  acceptSnapshot(input: unknown): boolean {
    if (!input || typeof input !== 'object') return false;
    const snapshot = input as Record<string, any>;
    const samples = ['position', 'ais', 'weather', 'motion'].map((kind) => snapshot[kind]);
    const session = samples[0]?.session;
    if (this.sessionReady && session === this.session) return false;
    if (
      typeof session !== 'string' ||
      !/^[a-f0-9]{64}$/.test(session) ||
      samples.some(
        (sample, index) =>
          !sample ||
          sample.session !== session ||
          sample.vessel !== this.vessel ||
          sample.device !== this.vessel ||
          sample.version !== 1 ||
          sample.capability !== ['position', 'ais', 'weather', 'motion'][index] ||
          sample.contract !== `mc33-demo-${sample.capability}`,
      )
    )
      return false;
    const gps = snapshot['position'];
    if (
      gps.source !== 'SIM-GNSS' ||
      !gps.data ||
      Object.keys(gps.data).sort().join(',') !== 'lat,lon' ||
      snapshot['motion'].source !== 'MC32-ADMITTED'
    )
      return false;
    const candidate = new Mc33State(this.vessel);
    candidate.session = session;
    candidate.device = this.vessel;
    candidate.targets = [];
    candidate.forecast = null;
    candidate.position = null;
    candidate.ledger = { events: {}, latest: {} };
    candidate.lastPositionAt = -Infinity;
    if (
      !candidate.acceptMotion(snapshot['motion'].data) ||
      !candidate.acceptPosition({
        lat: gps.data.lat,
        lon: gps.data.lon,
        timestamp: gps.timestamp,
        source: gps.source,
        heading: null,
        speed: null,
      }) ||
      !candidate.acceptAis(snapshot['ais']) ||
      !candidate.acceptForecast(snapshot['weather'])
    )
      return false;
    this.position = candidate.position;
    this.positionStatus = 'CURRENT';
    this.targets = candidate.targets;
    this.forecast = candidate.forecast;
    this.weatherStatus = 'current';
    this.motion = candidate.motion;
    this.motionVerified = true;
    this.sessionReady = true;
    this.session = session;
    this.device = this.vessel;
    this.ledger = candidate.ledger;
    this.lastPositionAt = candidate.lastPositionAt;
    this.baselineTargets = structuredClone(this.targets);
    this.baselineForecast = structuredClone(this.forecast);
    this.lastRejection = null;
    return true;
  }

  constructor(vessel = 'DEMO-VESSEL-01') {
    this.vessel = vessel;
    const context = this.context('SIM-AIS');
    const envelope = {
      version: 1,
      vessel: context.vessel,
      device: context.device,
      session: context.session,
      timestamp: '2026-01-01T11:59:59.000Z',
    };
    this.acceptAis({
      ...envelope,
      contract: 'mc33-demo-ais',
      source: 'SIM-AIS',
      capability: 'ais',
      eventId: 'AIS-1',
      data: {
        targetId: targets[0].id,
        latitude: targets[0].latitude,
        longitude: targets[0].longitude,
        course: targets[0].course,
        speed: targets[0].speed,
        speedUnit: 'kn',
      },
    });
    this.acceptForecast({
      ...envelope,
      contract: 'mc33-demo-weather',
      source: 'SIM-WEATHER',
      capability: 'weather',
      eventId: 'WEATHER-1',
      data: {
        area: forecast.area,
        issuedAt: forecast.issuedAt,
        validUntil: '2026-01-02T00:00:00.000Z',
        periods: forecast.periods,
      },
    });
    this.baselineTargets = structuredClone(this.targets);
    this.baselineForecast = structuredClone(this.forecast);
  }

  acceptPosition(value: Position): boolean {
    const observed = Date.parse(value?.timestamp);
    const now = Date.parse(this.clock);
    if (
      !value ||
      value.source !== 'SIM-GNSS' ||
      !Number.isFinite(value.lat) ||
      Math.abs(value.lat) > 90 ||
      !Number.isFinite(value.lon) ||
      Math.abs(value.lon) > 180 ||
      !Number.isFinite(observed) ||
      observed > now ||
      now - observed > 60_000 ||
      observed <= this.lastPositionAt ||
      (value.heading !== null &&
        (!Number.isFinite(value.heading) || value.heading < 0 || value.heading >= 360)) ||
      (value.speed !== null && (!Number.isFinite(value.speed) || value.speed < 0))
    ) {
      this.lastRejection = 'INVALID_POSITION';
      return false;
    }
    this.lastPositionAt = observed;
    this.position = {
      ...value,
      heading: this.motion?.heading ?? null,
      speed: this.motion?.speed ?? null,
    };
    this.positionStatus = 'CURRENT';
    this.lastRejection = null;
    return true;
  }

  setScenario(scenario: Scenario): void {
    this.scenario = scenario;
    if (scenario === 'NORMAL_OPERATION' || scenario === 'NETWORK_RECOVERY') {
      this.clock = time;
      if (this.position) this.positionStatus = 'STALE';
      this.targets = this.targets.map((target) => ({ ...target, status: 'stale' }));
      if (this.forecast) this.weatherStatus = 'stale';
      this.offline = false;
      this.cached = false;
      this.lastRejection = null;
    } else if (scenario === 'GNSS_LOSS') {
      this.position = null;
      this.positionStatus = 'UNAVAILABLE';
    } else if (scenario === 'GNSS_RECOVERY') {
      this.clock = time;
      this.position = null;
      this.positionStatus = 'UNAVAILABLE';
    } else if (scenario === 'AIS_STALE') {
      this.clock = new Date(Date.parse(time) + 121_000).toISOString();
      this.targets = this.targets.map((target) => ({
        ...target,
        status:
          Date.parse(this.clock) - Date.parse(target.observedAt) > 120_000
            ? 'stale'
            : target.status,
      }));
      if (this.position && Date.parse(this.clock) - Date.parse(this.position.timestamp) > 60_000)
        this.positionStatus = 'STALE';
    } else if (scenario === 'AIS_TARGET_LOST') {
      this.targets = this.targets.map((target) => ({ ...target, status: 'lost' }));
    } else if (scenario === 'WEATHER_EXPIRED') {
      if (this.forecast) {
        this.clock = new Date(Date.parse(this.forecast.validUntil) + 1).toISOString();
        this.weatherStatus =
          Date.parse(this.clock) > Date.parse(this.forecast.validUntil) ? 'stale' : 'current';
        if (this.position) this.positionStatus = 'STALE';
        this.targets = this.targets.map((target) => ({
          ...target,
          status: target.status === 'lost' ? 'lost' : 'stale',
        }));
      }
    } else if (scenario === 'WEATHER_UNAVAILABLE') {
      this.forecast = null;
      this.weatherStatus = 'unavailable';
    } else if (scenario === 'OFFLINE_MODE') {
      this.offline = true;
      this.cached = true;
      if (this.position) this.positionStatus = 'STALE';
      this.targets = this.targets.map((target) => ({ ...target, status: 'stale' }));
      if (this.forecast) this.weatherStatus = 'stale';
    } else if (scenario === 'INVALID_OBSERVATION') {
      this.acceptPosition({ ...position, lat: 100 });
    } else if (scenario === 'UNAUTHORIZED_SOURCE') {
      this.acceptPosition({ ...position, source: 'UNKNOWN' });
    } else if (scenario === 'INCOMPATIBLE_CONTRACT') {
      this.acceptAis({
        contract: 'mc33-demo-ais',
        version: 2,
        vessel: this.vessel,
        device: 'DEMO-DEVICE',
        session: 'DEMO-LOCAL',
        source: 'SIM-AIS',
        capability: 'ais',
        eventId: 'bad-version',
        timestamp: this.clock,
        data: {
          targetId: 'SIM-102',
          latitude: 42.25,
          longitude: -8.7,
          course: null,
          speed: null,
          speedUnit: 'kn',
        },
      });
    }
  }
}
