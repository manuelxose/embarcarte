import type { Mc35Pilot, PilotCommand, PilotHealth } from './mc35-pilot-model';

export const MC35_PILOT_SCENARIOS = [
  'PILOT_NORMAL',
  'PILOT_GNSS_LOSS',
  'PILOT_STALE_HEADING',
  'PILOT_SENSOR_DISCONNECTED',
  'PILOT_HUB_DISCONNECTED',
  'PILOT_COMMUNICATION_LOSS',
  'PILOT_COMMAND_EXPIRED',
  'PILOT_COMMAND_REPLAY',
  'PILOT_UNAUTHORIZED_COMMAND',
  'PILOT_WATCHDOG_TIMEOUT',
  'PILOT_MANUAL_OVERRIDE',
  'PILOT_SOFTWARE_STOP',
  'PILOT_INVALID_RECOVERY',
  'PILOT_RECOVERY',
  'PILOT_UNSUPPORTED_ACTUATION',
] as const;
export type Mc35PilotScenario = (typeof MC35_PILOT_SCENARIOS)[number];

const faults: Partial<Record<Mc35PilotScenario, keyof PilotHealth>> = {
  PILOT_GNSS_LOSS: 'gnss',
  PILOT_STALE_HEADING: 'headingFresh',
  PILOT_SENSOR_DISCONNECTED: 'sensor',
  PILOT_HUB_DISCONNECTED: 'hub',
  PILOT_COMMUNICATION_LOSS: 'communications',
  PILOT_WATCHDOG_TIMEOUT: 'watchdog',
};

/** Applies a deterministic trigger to an existing healthy, active simulation. */
export function applyMc35PilotScenario(
  pilot: Mc35Pilot,
  scenario: Mc35PilotScenario,
  context: { vessel: string; session: string; now: number; operation: string },
): { accepted: boolean | null; mode: string; reason: string } {
  if (!MC35_PILOT_SCENARIOS.includes(scenario)) throw new TypeError('UNKNOWN_SCENARIO');
  if (
    pilot.mode !== 'SUPERVISED_ACTIVE' ||
    !pilot.healthy ||
    !context.operation ||
    !Number.isFinite(context.now)
  )
    throw new TypeError('INVALID_SCENARIO_CONTEXT');
  const command = (type: PilotCommand['type'], overrides: Partial<PilotCommand> = {}) =>
    pilot.command({
      id: context.operation,
      vessel: context.vessel,
      session: context.session,
      issuedAt: context.now,
      type,
      ...overrides,
    });
  let accepted: boolean | null = null;
  const fault = faults[scenario];
  if (fault) pilot.updateHealth({ ...pilot.health, [fault]: false });
  else
    switch (scenario) {
      case 'PILOT_NORMAL':
        accepted = command('target', { target: 90 });
        break;
      case 'PILOT_COMMAND_EXPIRED':
        accepted = command('target', { target: 90, issuedAt: context.now - 30_001 });
        break;
      case 'PILOT_COMMAND_REPLAY':
        if (!command('target', { target: 45 })) throw new TypeError('INVALID_SCENARIO_CONTEXT');
        accepted = command('target', { target: 90 });
        break;
      case 'PILOT_UNAUTHORIZED_COMMAND':
        accepted = command('target', { target: 90, vessel: `${context.vessel}-foreign` });
        break;
      case 'PILOT_MANUAL_OVERRIDE':
        accepted = command('override');
        break;
      case 'PILOT_SOFTWARE_STOP':
        accepted = command('stop');
        break;
      case 'PILOT_INVALID_RECOVERY':
        pilot.updateHealth({ ...pilot.health, gnss: false });
        accepted = command('recover');
        break;
      case 'PILOT_RECOVERY': {
        const health = { ...pilot.health };
        pilot.updateHealth({ ...health, gnss: false });
        pilot.updateHealth(health);
        accepted = command('recover');
        break;
      }
      case 'PILOT_UNSUPPORTED_ACTUATION':
        accepted = command('physical-actuation' as PilotCommand['type']);
        break;
    }
  return { accepted, mode: pilot.mode, reason: pilot.reason || pilot.history.at(-1) || '' };
}
