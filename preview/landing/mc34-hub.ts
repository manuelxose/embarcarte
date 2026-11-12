/** Local simulated SENSE readings; this is not MC-32 authentication or a hardware interface. */
export type SenseSample = {
  version: 1;
  id: string;
  vessel: string;
  session: string;
  sourceId: 'SIM-SENSE';
  sensorId: 'SIM-SPEED';
  kind: 'speed';
  value: number;
  unit: 'm/s';
  observedAt: string;
};

export class Mc34Hub {
  private gatewayConnected = true;
  private sourceConnected = true;
  private events = new Map<string, string>();
  private readings: SenseSample[] = [];
  private rejected = 0;
  private error: string | null = null;
  readonly vessel: string;
  readonly session: string;
  private readonly now: () => number;

  constructor(vessel: string, session: string, now: () => number) {
    this.vessel = vessel;
    this.session = session;
    this.now = now;
  }

  submit(sample: SenseSample): boolean {
    const reject = (reason: string) => {
      this.rejected++;
      this.error = reason;
      return false;
    };
    if (!this.gatewayConnected) return reject('GATEWAY_DISCONNECTED');
    if (!this.sourceConnected) return reject('SOURCE_DISCONNECTED');
    if (!sample || typeof sample !== 'object' || Array.isArray(sample))
      return reject('INVALID_DATA');
    if (!this.vessel || !this.session) return reject('UNAUTHORIZED');
    if (
      Object.keys(sample).sort().join(',') !==
      'id,kind,observedAt,sensorId,session,sourceId,unit,value,version,vessel'
    )
      return reject('INVALID_DATA');
    if (sample.version !== 1) return reject('INCOMPATIBLE_CONTRACT');
    if (
      sample.vessel !== this.vessel ||
      sample.session !== this.session ||
      sample.sourceId !== 'SIM-SENSE' ||
      sample.sensorId !== 'SIM-SPEED'
    )
      return reject('UNAUTHORIZED');
    if (sample.kind !== 'speed') return reject('UNSUPPORTED_CAPABILITY');
    if (
      sample.unit !== 'm/s' ||
      typeof sample.value !== 'number' ||
      !Number.isFinite(sample.value) ||
      sample.value < 0 ||
      typeof sample.id !== 'string' ||
      !sample.id.trim()
    )
      return reject('INVALID_DATA');
    const observed = typeof sample.observedAt === 'string' ? Date.parse(sample.observedAt) : NaN;
    const now = this.now();
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(observed) ||
      new Date(observed).toISOString() !== sample.observedAt ||
      observed > now ||
      now - observed > 60_000
    )
      return reject('INVALID_TIME');
    const fingerprint = JSON.stringify([
      sample.version,
      sample.id,
      sample.vessel,
      sample.session,
      sample.sourceId,
      sample.sensorId,
      sample.kind,
      sample.value,
      sample.unit,
      sample.observedAt,
    ]);
    if (this.events.has(sample.id))
      return reject(
        this.events.get(sample.id) === fingerprint ? 'DUPLICATE' : 'CONFLICTING_DUPLICATE',
      );
    const last = this.readings.at(-1);
    if (last && observed <= Date.parse(last.observedAt)) return reject('OUT_OF_ORDER');
    this.events.set(sample.id, fingerprint);
    this.readings.push({ ...sample });
    this.error = null;
    return true;
  }

  disconnectGateway(): void {
    this.gatewayConnected = false;
    this.error = 'GATEWAY_DISCONNECTED';
  }
  connectGateway(): void {
    this.gatewayConnected = true;
  }
  disconnectSource(): void {
    this.sourceConnected = false;
    this.error = 'SOURCE_DISCONNECTED';
  }
  connectSource(): void {
    this.sourceConnected = true;
  }

  read() {
    const latest = this.readings.at(-1) ?? null;
    const now = this.now();
    const status =
      !this.gatewayConnected || !this.sourceConnected
        ? 'disconnected'
        : this.error
          ? 'invalid'
          : !latest ||
              !Number.isFinite(now) ||
              now < Date.parse(latest.observedAt) ||
              now - Date.parse(latest.observedAt) > 60_000
            ? 'stale'
            : 'normal';
    return {
      gateway: 'SIM-HUB',
      source: 'SIM-SENSE',
      sensor: 'SIM-SPEED',
      vessel: this.vessel,
      gatewayConnected: this.gatewayConnected,
      sourceConnected: this.sourceConnected,
      capabilities: ['speed'] as const,
      status,
      accepted: this.readings.length,
      rejected: this.rejected,
      error: this.error,
      latest: latest ? { ...latest } : null,
      history: this.readings.map((reading) => ({ ...reading })),
    };
  }
}
