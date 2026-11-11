// Test-only protocol boundary. Device declarations are untrusted and never grant access.
import { OBSERVATION_UNITS } from './mc32-observation.mjs';

export const OBSERVATION_PROTOCOL_VERSION = '1.0';
const exactKeys = (value, keys) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key));
const identifier = (value) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 128;
const version = (value) =>
  typeof value === 'string' && value.length <= 16 && /^(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value);
const capabilities = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.length <= Object.keys(OBSERVATION_UNITS).length &&
  value.every((kind) => typeof kind === 'string' && Object.hasOwn(OBSERVATION_UNITS, kind)) &&
  new Set(value).size === value.length;

export function negotiateObservation(application, device) {
  if (
    !exactKeys(application, ['version', 'capabilities']) ||
    !exactKeys(device, ['deviceId', 'sourceId', 'versions', 'capabilities']) ||
    !identifier(device.deviceId) ||
    !identifier(device.sourceId) ||
    !version(application.version) ||
    !Array.isArray(device.versions) ||
    device.versions.length === 0 ||
    device.versions.some((item) => !version(item)) ||
    new Set(device.versions).size !== device.versions.length
  )
    return 'MALFORMED_NEGOTIATION';
  if (
    application.version !== OBSERVATION_PROTOCOL_VERSION ||
    !device.versions.includes(OBSERVATION_PROTOCOL_VERSION)
  )
    return 'INCOMPATIBLE_VERSION';
  if (!capabilities(application.capabilities) || !capabilities(device.capabilities))
    return 'UNKNOWN_CAPABILITY';
  if (!application.capabilities.some((kind) => device.capabilities.includes(kind)))
    return 'NO_COMMON_CAPABILITY';
  return null;
}
