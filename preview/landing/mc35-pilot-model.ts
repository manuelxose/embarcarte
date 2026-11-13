/** Software-only steering model. It has no transport, actuator or physical I/O. */
export type PilotHealth = {
  gnss: boolean;
  headingFresh: boolean;
  sensor: boolean;
  hub: boolean;
  communications: boolean;
  watchdog: boolean;
  supervisor: boolean;
};
export type PilotMode = 'DISARMED' | 'READY' | 'SUPERVISED_ACTIVE' | 'STOPPED' | 'FAULT_LOCKED';
export type PilotCommand = {
  id: string;
  vessel: string;
  session: string;
  issuedAt: number;
  type: 'prepare' | 'arm' | 'target' | 'stop' | 'override' | 'recover' | 'disarm';
  target?: number;
};

export class Mc35Pilot {
  mode: PilotMode = 'DISARMED';
  health: PilotHealth = {
    gnss: true,
    headingFresh: true,
    sensor: true,
    hub: true,
    communications: true,
    watchdog: true,
    supervisor: false,
  };
  heading: number;
  target: number | null = null;
  reason = '';
  history: string[] = [];
  private used = new Set<string>();
  readonly vessel: string;
  private readonly session: string;
  private readonly now: () => number;

  constructor(vessel: string, session: string, heading: number, now: () => number) {
    if (!vessel || !session || !Number.isFinite(heading) || heading < 0 || heading >= 360)
      throw new TypeError('INVALID_CONTEXT');
    this.vessel = vessel;
    this.session = session;
    this.now = now;
    this.heading = heading;
  }

  get healthy(): boolean {
    return (
      ['gnss', 'headingFresh', 'sensor', 'hub', 'communications', 'watchdog', 'supervisor'] as const
    ).every((key) => this.health[key] === true);
  }

  updateHealth(health: PilotHealth): void {
    this.health = { ...health };
    if (!this.healthy && (this.mode === 'READY' || this.mode === 'SUPERVISED_ACTIVE')) {
      this.mode = 'FAULT_LOCKED';
      this.reason = Object.entries(this.health)
        .filter(([, value]) => value !== true)
        .map(([key]) => key)
        .join(', ');
      this.history.push(`FAULT: ${this.reason}`);
    }
  }

  canRecover(command: PilotCommand): boolean {
    const now = this.now();
    return Boolean(
      command &&
      command.type === 'recover' &&
      command.vessel === this.vessel &&
      command.session === this.session &&
      typeof command.id === 'string' &&
      command.id.trim() &&
      !this.used.has(command.id) &&
      Number.isFinite(now) &&
      Number.isFinite(command.issuedAt) &&
      command.issuedAt <= now + 250 &&
      now - command.issuedAt <= 30_000 &&
      ['STOPPED', 'FAULT_LOCKED'].includes(this.mode) &&
      this.healthy,
    );
  }

  restoreStop(mode: 'STOPPED' | 'FAULT_LOCKED', reason: string): void {
    if (!['STOPPED', 'FAULT_LOCKED'].includes(mode) || typeof reason !== 'string')
      throw new TypeError('INVALID_STOP');
    this.mode = mode;
    this.reason = reason;
    this.target = null;
    this.history.push(`RESTORED: ${mode} ${reason}`);
  }

  command(command: PilotCommand): boolean {
    const reject = (reason: string) => {
      this.history.push(`REJECTED: ${reason}`);
      return false;
    };
    if (!command || command.vessel !== this.vessel || command.session !== this.session)
      return reject('UNAUTHORIZED');
    if (typeof command.id !== 'string' || !command.id.trim()) return reject('INVALID_ID');
    if (this.used.has(command.id)) return reject('REPLAY');
    const now = this.now();
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(command.issuedAt) ||
      command.issuedAt > now + 250 ||
      now - command.issuedAt > 30_000
    )
      return reject('EXPIRED');
    this.used.add(command.id);
    switch (command.type) {
      case 'prepare':
        if (this.mode !== 'DISARMED' || !this.healthy) return reject('PREREQUISITES');
        this.mode = 'READY';
        break;
      case 'arm':
        if (this.mode !== 'READY' || !this.healthy) return reject('PREREQUISITES');
        this.mode = 'SUPERVISED_ACTIVE';
        break;
      case 'target':
        if (this.mode !== 'SUPERVISED_ACTIVE' || !this.healthy) return reject('INHIBITED');
        if (
          typeof command.target !== 'number' ||
          !Number.isFinite(command.target) ||
          command.target < 0 ||
          command.target >= 360
        )
          return reject('INVALID_TARGET');
        this.target = command.target;
        break;
      case 'stop':
      case 'override':
        this.mode = 'STOPPED';
        this.reason = command.type;
        this.target = null;
        break;
      case 'recover':
        if (!['STOPPED', 'FAULT_LOCKED'].includes(this.mode) || !this.healthy)
          return reject('RECOVERY_PREREQUISITES');
        this.mode = 'DISARMED';
        this.reason = '';
        this.target = null;
        break;
      case 'disarm':
        if (this.mode === 'STOPPED' || this.mode === 'FAULT_LOCKED')
          return reject('RECOVERY_REQUIRED');
        this.mode = 'DISARMED';
        this.target = null;
        break;
      default:
        return reject('UNSUPPORTED_ACTUATION');
    }
    this.history.push(`ACCEPTED: ${command.type}`);
    return true;
  }

  tick(): void {
    if (this.mode !== 'SUPERVISED_ACTIVE' || !this.healthy || this.target === null) return;
    const delta = ((this.target - this.heading + 540) % 360) - 180;
    this.heading = (this.heading + Math.sign(delta) * Math.min(Math.abs(delta), 5) + 360) % 360;
  }
}
