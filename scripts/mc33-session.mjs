// Synthetic server-only session, independent of the MC-32 observation schema.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { requireDemoVessel } from './mc35-fleet-vessel-id.mjs';

export function createMc33Session({ now, validators, vessel = 'DEMO-VESSEL-01' }) {
  requireDemoVessel(vessel);
  const expectedVessel = vessel;
  const key = randomBytes(32);
  const session = randomBytes(32).toString('hex');
  const expiresAt = now() + 60_000;
  const seen = new Map();
  const latest = new Map();
  const sources = {
    position: 'SIM-GNSS',
    ais: 'SIM-AIS',
    weather: 'SIM-WEATHER',
    motion: 'MC32-ADMITTED',
  };
  const signature = (payload) =>
    createHmac('sha256', key).update(JSON.stringify(payload)).digest('hex');
  return {
    emit(kind, data, eventId, timestamp) {
      if (!Object.hasOwn(sources, kind)) throw new TypeError('UNSUPPORTED_CAPABILITY');
      const payload = {
        contract: `mc33-demo-${kind}`,
        version: 1,
        vessel,
        device: vessel,
        session,
        source: sources[kind],
        capability: kind,
        eventId,
        timestamp,
        data,
      };
      return { payload, signature: signature(payload) };
    },
    admit(envelope) {
      const reject = (error) => ({ error });
      if (now() >= expiresAt) return reject('EXPIRED_SESSION');
      if (
        !envelope ||
        typeof envelope !== 'object' ||
        Object.keys(envelope).sort().join(',') !== 'payload,signature' ||
        typeof envelope.signature !== 'string' ||
        !/^[a-f0-9]{64}$/.test(envelope.signature)
      )
        return reject('INVALID_ENVELOPE');
      const payload = envelope.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload))
        return reject('INVALID_ENVELOPE');
      let expected;
      try {
        expected = Buffer.from(signature(payload), 'hex');
      } catch {
        return reject('INVALID_ENVELOPE');
      }
      if (!timingSafeEqual(expected, Buffer.from(envelope.signature, 'hex')))
        return reject('INVALID_SIGNATURE');
      const { capability, vessel, device, source, version, contract, eventId, timestamp, data } =
        payload;
      if (
        !Object.hasOwn(sources, capability) ||
        source !== sources[capability] ||
        vessel !== expectedVessel ||
        device !== expectedVessel ||
        payload.session !== session
      )
        return reject('UNAUTHORIZED');
      if (version !== 1 || contract !== `mc33-demo-${capability}`)
        return reject('INCOMPATIBLE_CONTRACT');
      const observed = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
      if (
        !eventId ||
        typeof eventId !== 'string' ||
        !Number.isFinite(observed) ||
        new Date(observed).toISOString() !== timestamp ||
        observed > now() ||
        now() - observed > 60_000
      )
        return reject('INVALID_TIME');
      const fingerprint = JSON.stringify(payload);
      if (seen.has(eventId))
        return reject(seen.get(eventId) === fingerprint ? 'DUPLICATE' : 'CONFLICTING_DUPLICATE');
      if (latest.has(capability) && observed <= latest.get(capability))
        return reject('OUT_OF_ORDER');
      try {
        if (
          typeof validators[capability] !== 'function' ||
          validators[capability](data, payload) !== true
        )
          return reject('INVALID_DATA');
      } catch {
        return reject('INVALID_DATA');
      }
      seen.set(eventId, fingerprint);
      latest.set(capability, observed);
      return { accepted: structuredClone(payload) };
    },
  };
}
