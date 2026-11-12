/** Local synthetic-data checks. These are not MC-32 authentication or contracts. */
export type DemoContext = {
  vessel: string;
  device: string;
  session: string;
  source: string;
  capabilities: readonly string[];
  now: number;
};

export type DemoState = {
  events: Readonly<Record<string, string>>;
  latest: Readonly<Record<string, number>>;
};

export type DemoResult = { accepted: boolean; reason: string; state: DemoState };

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const exactKeys = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
const time = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))
    return NaN;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value ? parsed : NaN;
};
const numberIn = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const nonempty = (value: unknown) => typeof value === 'string' && value.trim().length > 0;

const ENVELOPE_KEYS = [
  'contract',
  'version',
  'vessel',
  'device',
  'session',
  'source',
  'capability',
  'eventId',
  'timestamp',
  'data',
] as const;

function admit(
  kind: 'ais' | 'weather',
  input: unknown,
  context: DemoContext,
  state: DemoState,
): DemoResult {
  const reject = (reason: string): DemoResult => ({ accepted: false, reason, state });
  if (!record(input) || !exactKeys(input, ENVELOPE_KEYS) || !record(input['data']))
    return reject('INVALID_FORMAT');
  if (input['contract'] !== `mc33-demo-${kind}` || input['version'] !== 1)
    return reject('INCOMPATIBLE_CONTRACT');
  if (
    !nonempty(context.vessel) ||
    !nonempty(context.device) ||
    !nonempty(context.session) ||
    !nonempty(context.source) ||
    input['vessel'] !== context.vessel ||
    input['device'] !== context.device ||
    input['session'] !== context.session ||
    input['source'] !== context.source ||
    input['capability'] !== kind ||
    !context.capabilities.includes(kind)
  )
    return reject('UNAUTHORIZED');
  if (!nonempty(input['eventId'])) return reject('INVALID_EVENT');
  const observed = time(input['timestamp']);
  if (!Number.isFinite(context.now) || !Number.isFinite(observed) || observed > context.now)
    return reject('INVALID_TIME');
  const data = input['data'];
  let stream: string = kind;
  if (kind === 'ais') {
    if (
      !exactKeys(data, ['targetId', 'latitude', 'longitude', 'course', 'speed', 'speedUnit']) ||
      !nonempty(data['targetId']) ||
      !numberIn(data['latitude'], -90, 90) ||
      !numberIn(data['longitude'], -180, 180) ||
      !(data['course'] === null || numberIn(data['course'], 0, 359.999999)) ||
      !(data['speed'] === null || numberIn(data['speed'], 0, 200)) ||
      data['speedUnit'] !== 'kn'
    )
      return reject('INVALID_DATA');
    if (context.now - observed > 120_000) return reject('STALE');
    stream = `ais:${data['targetId']}`;
  } else {
    if (
      !exactKeys(data, ['area', 'issuedAt', 'validUntil', 'periods']) ||
      !nonempty(data['area']) ||
      !Array.isArray(data['periods']) ||
      data['periods'].length === 0
    )
      return reject('INVALID_DATA');
    const issued = time(data['issuedAt']);
    const until = time(data['validUntil']);
    if (
      !Number.isFinite(issued) ||
      !Number.isFinite(until) ||
      issued > context.now ||
      issued > observed ||
      until <= issued
    )
      return reject('INVALID_TIME');
    if (until <= context.now) return reject('EXPIRED');
    let last = -Infinity;
    for (const period of data['periods']) {
      if (
        !record(period) ||
        !exactKeys(period, ['validAt', 'windSpeed', 'windDirection', 'unit']) ||
        period['unit'] !== 'kn' ||
        !numberIn(period['windSpeed'], 0, 200) ||
        !numberIn(period['windDirection'], 0, 359.999999)
      )
        return reject('INVALID_DATA');
      const valid = time(period['validAt']);
      if (!Number.isFinite(valid) || valid < issued || valid > until || valid <= last)
        return reject('INVALID_TIME');
      last = valid;
    }
  }
  const event = input['eventId'] as string;
  const fingerprint = JSON.stringify(input);
  if (Object.hasOwn(state.events, event))
    return reject(state.events[event] === fingerprint ? 'DUPLICATE' : 'CONFLICTING_DUPLICATE');
  if (Object.hasOwn(state.latest, stream) && observed <= state.latest[stream])
    return reject('OUT_OF_ORDER');
  return {
    accepted: true,
    reason: 'ACCEPTED',
    state: {
      events: { ...state.events, [event]: fingerprint },
      latest: { ...state.latest, [stream]: observed },
    },
  };
}

export const admitAis = (input: unknown, context: DemoContext, state: DemoState) =>
  admit('ais', input, context, state);
export const admitForecast = (input: unknown, context: DemoContext, state: DemoState) =>
  admit('weather', input, context, state);
