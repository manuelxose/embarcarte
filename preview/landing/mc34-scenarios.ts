import { Mc34Hub } from './mc34-hub';
import type { SenseSample } from './mc34-hub';
import { Mc34Watch } from './mc34-watch';
import type { WatchIdentity } from './mc34-watch';

export const MC34_SCENARIOS = [
  'NORMAL_OPERATION',
  'HUB_DISCONNECTED',
  'HUB_RECOVERY',
  'SENSOR_DISCONNECTED',
  'SENSOR_INVALID',
  'SENSOR_STALE',
  'SENSOR_RECOVERY',
  'DISPLAY_CONNECTION_LOST',
  'DISPLAY_RECOVERY',
  'WATCH_ALERT_TRIGGERED',
  'WATCH_ALERT_ACKNOWLEDGED',
  'WATCH_NETWORK_LOSS',
  'WATCH_NOTIFICATION_FAILED',
  'WATCH_RECOVERY',
  'UNAUTHORIZED_SOURCE',
  'INVALID_CAPABILITY',
  'CONTRACT_INCOMPATIBLE',
] as const;
export type Mc34Scenario = (typeof MC34_SCENARIOS)[number];

/** A fixed starting clock and fresh fixtures make each scenario independently repeatable. */
export class Mc34Scenarios {
  readonly identity: WatchIdentity;
  readonly initialTime: number;
  time: number;
  sequence = 0;
  hub: Mc34Hub;
  watch: Mc34Watch;
  displayConnected = true;
  scenario: Mc34Scenario = 'NORMAL_OPERATION';

  constructor(vessel: string, session: string, start: number) {
    if (!vessel || !session || !Number.isFinite(start)) throw new TypeError('INVALID_DEMO_CONTEXT');
    this.identity = { vessel, session, sourceId: 'SIM-SENSE' };
    this.initialTime = start;
    this.time = start;
    this.hub = new Mc34Hub(vessel, session, () => this.time);
    this.watch = new Mc34Watch(this.identity);
    this.submit(2);
  }

  submit(value: number, overrides: Record<string, unknown> = {}): boolean {
    this.time += 1000;
    const sample = {
      version: 1,
      id: `sense-${++this.sequence}`,
      vessel: this.identity.vessel,
      session: this.identity.session,
      sourceId: 'SIM-SENSE',
      sensorId: 'SIM-SPEED',
      kind: 'speed',
      value,
      unit: 'm/s',
      observedAt: new Date(this.time).toISOString(),
      ...overrides,
    } as SenseSample;
    const accepted = this.hub.submit(sample);
    if (accepted) this.watch.ingest(sample, this.identity, this.time);
    return accepted;
  }

  apply(scenario: Mc34Scenario): void {
    if (!MC34_SCENARIOS.includes(scenario)) throw new TypeError('UNKNOWN_SCENARIO');
    this.scenario = scenario;
    this.time = this.initialTime;
    this.sequence = 0;
    this.displayConnected = true;
    this.hub = new Mc34Hub(this.identity.vessel, this.identity.session, () => this.time);
    this.watch = new Mc34Watch(this.identity);
    this.submit(2);
    switch (scenario) {
      case 'HUB_DISCONNECTED':
        this.hub.disconnectGateway();
        break;
      case 'HUB_RECOVERY':
        this.hub.disconnectGateway();
        this.hub.connectGateway();
        this.submit(2);
        break;
      case 'SENSOR_DISCONNECTED':
        this.hub.disconnectSource();
        break;
      case 'SENSOR_INVALID':
        this.submit(-1);
        break;
      case 'SENSOR_STALE':
        this.time += 61_000;
        break;
      case 'SENSOR_RECOVERY':
        this.hub.disconnectSource();
        this.hub.connectSource();
        this.submit(2);
        break;
      case 'DISPLAY_CONNECTION_LOST':
        this.displayConnected = false;
        break;
      case 'DISPLAY_RECOVERY':
        this.displayConnected = false;
        this.displayConnected = true;
        break;
      case 'WATCH_ALERT_TRIGGERED':
        this.submit(6);
        break;
      case 'WATCH_ALERT_ACKNOWLEDGED':
        this.submit(6);
        this.watch.acknowledge(this.watch.alerts[0].id, 'scenario-ack', this.identity);
        break;
      case 'WATCH_NETWORK_LOSS':
        this.watch.connected = false;
        break;
      case 'WATCH_NOTIFICATION_FAILED':
        this.submit(6);
        this.watch.deliver(this.watch.alerts[0].id, this.identity, false);
        break;
      case 'WATCH_RECOVERY':
        this.submit(6);
        this.watch.deliver(this.watch.alerts[0].id, this.identity, false);
        this.watch.connected = false;
        this.watch.connected = true;
        this.watch.deliver(this.watch.alerts[0].id, this.identity, true);
        this.submit(2);
        break;
      case 'UNAUTHORIZED_SOURCE':
        this.submit(2, { sourceId: 'UNAUTHORIZED' });
        break;
      case 'INVALID_CAPABILITY':
        this.submit(2, { kind: 'unsupported' });
        break;
      case 'CONTRACT_INCOMPATIBLE':
        this.submit(2, { version: 99 });
        break;
    }
  }
}
