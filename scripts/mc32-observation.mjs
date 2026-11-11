// Standalone contract prototype; it is not connected to the vessel runtime.
const fields = ['version', 'id', 'deviceId', 'sourceId', 'kind', 'value', 'unit', 'observedAt'];
export const OBSERVATION_UNITS = Object.freeze({ heading: 'rad', speed: 'm/s' });

export function validateObservation() {
  // No verified identity backend or durable replay store is connected.
  return 'INGESTION_DISABLED';
}

export function validateObservationShapeForTest(sample, context) {
  if (
    !context ||
    !Number.isFinite(context.now) ||
    !Number.isFinite(context.maxAgeMs) ||
    context.maxAgeMs < 0 ||
    !(context.sources instanceof Set) ||
    !(context.devices instanceof Set) ||
    !(context.seenIds instanceof Set) ||
    !(context.lastBySource instanceof Map)
  )
    return 'INVALID_CONTEXT';
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) return 'MALFORMED';
  if (Object.keys(sample).some((key) => !fields.includes(key))) return 'UNKNOWN_FIELD';
  if (fields.some((key) => !Object.hasOwn(sample, key))) return 'MISSING_FIELD';
  if (sample.version !== '1.0') return 'UNSUPPORTED_VERSION';
  if (typeof sample.id !== 'string' || !sample.id.trim() || sample.id.length > 128)
    return 'INVALID_ID';
  if (
    typeof sample.sourceId !== 'string' ||
    !sample.sourceId.trim() ||
    sample.sourceId.length > 128 ||
    !context.sources.has(sample.sourceId)
  )
    return 'UNKNOWN_SOURCE';
  if (
    typeof sample.deviceId !== 'string' ||
    !sample.deviceId.trim() ||
    sample.deviceId.length > 128 ||
    !context.devices.has(sample.deviceId)
  )
    return 'UNKNOWN_DEVICE';
  if (
    !Object.hasOwn(OBSERVATION_UNITS, sample.kind) ||
    sample.unit !== OBSERVATION_UNITS[sample.kind]
  )
    return 'UNSUPPORTED_UNIT';
  if (typeof sample.value !== 'number' || !Number.isFinite(sample.value)) return 'INVALID_VALUE';
  if (
    (sample.kind === 'heading' && (sample.value < 0 || sample.value >= 2 * Math.PI)) ||
    (sample.kind === 'speed' && sample.value < 0)
  )
    return 'INVALID_VALUE';
  if (
    typeof sample.observedAt !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(sample.observedAt)
  )
    return 'INVALID_TIMESTAMP';
  const time = Date.parse(sample.observedAt);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== sample.observedAt)
    return 'INVALID_TIMESTAMP';
  if (time > context.now) return 'FUTURE';
  if (context.now - time > context.maxAgeMs) return 'STALE';
  if (context.seenIds.has(sample.id)) return 'DUPLICATE';
  const previous = context.lastBySource.get(`${sample.deviceId}:${sample.sourceId}:${sample.kind}`);
  if (previous !== undefined && time <= previous) return 'OUT_OF_ORDER';
  return null;
}

// Structural validation for internal storage; identity and freshness remain ingestion responsibilities.
export function validateStoredObservation(sample) {
  const parsed = typeof sample?.observedAt === 'string' ? Date.parse(sample.observedAt) : NaN;
  return validateObservationShapeForTest(sample, {
    now: Number.isFinite(parsed) ? parsed : 0,
    maxAgeMs: 0,
    sources: new Set([sample?.sourceId]),
    devices: new Set([sample?.deviceId]),
    seenIds: new Set(),
    lastBySource: new Map(),
  });
}
