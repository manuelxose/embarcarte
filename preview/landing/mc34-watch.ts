// Local simulation only. Authentication and observation admission belong to the upstream session.
export type WatchIdentity = { vessel: string; session: string; sourceId: string };
export type WatchSample = {
  id: string;
  version: number;
  vessel: string;
  session: string;
  sourceId: string;
  sensorId: string;
  kind: string;
  value: number;
  unit: string;
  observedAt: string;
};
export type WatchAlert = {
  id: string;
  vessel: string;
  sourceId: string;
  observedAt: string;
  severity: 'warning';
  acknowledged: boolean;
  delivery: 'pending' | 'failed' | 'delivered';
};

export class Mc34Watch {
  private readonly expectedIdentity: WatchIdentity;
  connected = true;
  lastUpdate: string | null = null;
  private currentMeasurement: WatchSample | null = null;
  private alertHistory: WatchAlert[] = [];
  private events = new Map<string, string>();
  private acknowledgements = new Set<string>();

  constructor(identity: WatchIdentity) {
    this.expectedIdentity = { ...identity };
  }

  get identity(): WatchIdentity {
    return { ...this.expectedIdentity };
  }
  get measurement(): WatchSample | null {
    return this.currentMeasurement ? { ...this.currentMeasurement } : null;
  }
  get alerts(): WatchAlert[] {
    return this.alertHistory.map((alert) => ({ ...alert }));
  }

  private authorized(identity: WatchIdentity): boolean {
    return (
      Boolean(
        identity &&
        this.expectedIdentity.vessel &&
        this.expectedIdentity.session &&
        this.expectedIdentity.sourceId,
      ) &&
      identity.vessel === this.expectedIdentity.vessel &&
      identity.session === this.expectedIdentity.session &&
      identity.sourceId === this.expectedIdentity.sourceId
    );
  }

  status(now: number): 'unavailable' | 'stale' | 'current' {
    if (!this.connected || !this.lastUpdate) return 'unavailable';
    return Number.isFinite(now) &&
      now >= Date.parse(this.lastUpdate) &&
      now - Date.parse(this.lastUpdate) <= 60_000
      ? 'current'
      : 'stale';
  }

  ingest(sample: WatchSample, identity: WatchIdentity, now: number): string {
    if (
      !this.authorized(identity) ||
      !sample ||
      typeof sample !== 'object' ||
      Array.isArray(sample) ||
      sample.vessel !== identity.vessel ||
      sample.session !== identity.session ||
      sample.sourceId !== identity.sourceId ||
      sample.sensorId !== 'SIM-SPEED'
    )
      return 'UNAUTHORIZED';
    if (!this.connected) return 'OFFLINE';
    if (
      Object.keys(sample).sort().join(',') !==
      'id,kind,observedAt,sensorId,session,sourceId,unit,value,version,vessel'
    )
      return 'INVALID_DATA';
    if (
      sample.version !== 1 ||
      sample.kind !== 'speed' ||
      sample.unit !== 'm/s' ||
      typeof sample.value !== 'number' ||
      !Number.isFinite(sample.value) ||
      sample.value < 0 ||
      typeof sample.id !== 'string' ||
      !sample.id.trim()
    )
      return 'INVALID_DATA';
    const observed = Date.parse(sample.observedAt);
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(observed) ||
      new Date(observed).toISOString() !== sample.observedAt ||
      observed > now ||
      now - observed > 60_000
    )
      return 'STALE_OR_INVALID_TIME';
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
      return this.events.get(sample.id) === fingerprint ? 'DUPLICATE' : 'CONFLICT';
    if (this.lastUpdate && observed <= Date.parse(this.lastUpdate)) return 'OUT_OF_ORDER';
    this.events.set(sample.id, fingerprint);
    this.currentMeasurement = { ...sample };
    this.lastUpdate = sample.observedAt;
    // Demonstration threshold only; it is not a navigational safety recommendation.
    if (sample.value > 5)
      this.alertHistory.push({
        id: sample.id,
        vessel: identity.vessel,
        sourceId: identity.sourceId,
        observedAt: sample.observedAt,
        severity: 'warning',
        acknowledged: false,
        delivery: 'pending',
      });
    return 'ACCEPTED';
  }

  acknowledge(alertId: string, acknowledgementId: string, identity: WatchIdentity): string {
    if (!this.authorized(identity)) return 'UNAUTHORIZED';
    const alert = this.alertHistory.find(
      (item) =>
        item.id === alertId &&
        item.vessel === identity.vessel &&
        item.sourceId === identity.sourceId,
    );
    if (!alert || typeof acknowledgementId !== 'string' || !acknowledgementId.trim())
      return 'INVALID_ACKNOWLEDGEMENT';
    if (this.acknowledgements.has(acknowledgementId) || alert.acknowledged) return 'DUPLICATE';
    this.acknowledgements.add(acknowledgementId);
    alert.acknowledged = true;
    return 'ACKNOWLEDGED';
  }

  deliver(alertId: string, identity: WatchIdentity, succeeds: boolean): string {
    if (!this.authorized(identity)) return 'UNAUTHORIZED';
    if (typeof succeeds !== 'boolean') return 'INVALID_DELIVERY';
    const alert = this.alertHistory.find(
      (item) =>
        item.id === alertId &&
        item.vessel === identity.vessel &&
        item.sourceId === identity.sourceId,
    );
    if (!alert) return 'NOT_FOUND';
    if (alert.delivery === 'delivered') return 'DUPLICATE';
    if (!this.connected) return 'OFFLINE';
    alert.delivery = succeeds ? 'delivered' : 'failed';
    return alert.delivery === 'delivered' ? 'DELIVERED' : 'FAILED';
  }
}
