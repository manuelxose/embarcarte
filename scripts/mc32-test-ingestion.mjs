// Isolated test integration only: no production issuer, transport or hardware consumer.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReplayStore } from './mc32-replay-store.mjs';
import { validateObservationShapeForTest } from './mc32-observation.mjs';
import { negotiateObservation } from './mc32-negotiated-observation.mjs';

// An explicit contract is required; standalone tests supply a local fixture contract.
export function createTestIngestion(path, grants, now = Date.now, contract, identityKeys) {
  if (
    !contract ||
    typeof contract.validateMc32Observation !== 'function' ||
    typeof contract.negotiateMc32Observation !== 'function'
  )
    throw new TypeError('Invalid observation contract');
  if (
    !(identityKeys instanceof Map) ||
    identityKeys.size === 0 ||
    [...identityKeys].some(
      ([principal, key]) =>
        typeof principal !== 'string' ||
        !principal ||
        principal.includes('\0') ||
        !Buffer.isBuffer(key) ||
        key.length < 32,
    ) ||
    new Set([...identityKeys.values()].map((key) => key.toString('hex'))).size !== identityKeys.size
  )
    throw new TypeError('Invalid synthetic identity keys');
  const keys = new Map([...identityKeys].map(([principal, key]) => [principal, Buffer.from(key)]));
  function checkContract(fn, ...args) {
    try {
      const result = contract[fn](...args);
      return result === null
        ? null
        : typeof result === 'string' && result
          ? result
          : 'CONTRACT_ERROR';
    } catch {
      return 'CONTRACT_ERROR';
    }
  }
  const credentials = new Map();
  const sessions = new Map();
  const challenges = new Map();
  let lastNow = 0;
  let closed = false;
  function checkClock(time) {
    if (!Number.isSafeInteger(time) || time < lastNow) return false;
    lastNow = time;
    return true;
  }
  function pruneCredentials(time) {
    const removed = new Set();
    for (const [token, credential] of credentials) {
      if (credential.revoked || credential.expiresAt <= time) {
        credentials.delete(token);
        removed.add(token);
      }
    }
    for (const [sessionId, session] of sessions)
      if (removed.has(session.token)) sessions.delete(sessionId);
  }
  function credentialError(token, time) {
    if (closed) return 'STORAGE_FAILURE';
    if (!checkClock(time)) return 'INVALID_CLOCK';
    const credential = typeof token === 'string' ? credentials.get(token) : undefined;
    if (!credential) return 'INVALID_CREDENTIAL';
    if (credential.revoked) return 'REVOKED';
    if (!Number.isSafeInteger(credential.expiresAt) || credential.expiresAt <= time)
      return 'EXPIRED_CREDENTIAL';
    return null;
  }
  const store = createReplayStore(path);
  function read(token, sessionId, kind) {
    const error = credentialError(token, now());
    if (error) return { error };
    const session = typeof sessionId === 'string' ? sessions.get(sessionId) : undefined;
    if (!session || session.token !== token) return { error: 'INVALID_SESSION' };
    if (!session.allowed.includes(kind)) return { error: 'UNSUPPORTED_CAPABILITY' };
    const principal = credentials.get(token).principal;
    if (
      !grants.some(
        (g) =>
          g.principal === principal &&
          g.deviceId === session.deviceId &&
          g.sourceId === session.sourceId &&
          g.kind === kind &&
          g.capability === 'observe',
      )
    )
      return { error: 'UNAUTHORIZED' };
    try {
      return {
        [kind]:
          kind === 'heading'
            ? store.readHeading(session.deviceId, session.sourceId)
            : store.readSpeed(session.deviceId, session.sourceId),
      };
    } catch {
      return { error: 'STORAGE_FAILURE' };
    }
  }
  return {
    challenge(principal) {
      if (closed) return null;
      const time = now();
      if (
        !checkClock(time) ||
        !Number.isSafeInteger(time + 30000) ||
        !keys.has(principal) ||
        !grants.some((grant) => grant.principal === principal)
      )
        return null;
      for (const [challenge, entry] of challenges)
        if (entry.expiresAt <= time) challenges.delete(challenge);
      if (
        challenges.size >= 1024 ||
        [...challenges.values()].filter((entry) => entry.principal === principal).length >= 64
      )
        return null;
      const challenge = randomBytes(32).toString('hex');
      challenges.set(challenge, { principal, expiresAt: time + 30000 });
      return challenge;
    },
    issue(principal, expiresAt, challenge, signature) {
      if (closed) return null;
      const time = now();
      const entry = typeof challenge === 'string' ? challenges.get(challenge) : undefined;
      const key = keys.get(principal);
      if (
        !checkClock(time) ||
        !entry ||
        entry.principal !== principal ||
        entry.expiresAt <= time ||
        !key ||
        !Number.isSafeInteger(expiresAt) ||
        expiresAt <= time ||
        expiresAt - time > 60000 ||
        !Buffer.isBuffer(signature)
      )
        return null;
      const expected = createHmac('sha256', key)
        .update('mc32-issue-v1\0')
        .update(principal)
        .update('\0')
        .update(challenge)
        .update('\0')
        .update(String(expiresAt))
        .digest();
      if (signature.length !== expected.length || !timingSafeEqual(signature, expected))
        return null;
      pruneCredentials(time);
      if (credentials.size >= 1024) return null;
      challenges.delete(challenge);
      const token = randomBytes(32).toString('hex');
      credentials.set(token, { principal, expiresAt, revoked: false });
      return token;
    },
    revoke(token) {
      const c = credentials.get(token);
      if (c) c.revoked = true;
    },
    revokeIdentity(principal) {
      keys.delete(principal);
      for (const credential of credentials.values())
        if (credential.principal === principal) credential.revoked = true;
      for (const [challenge, entry] of challenges)
        if (entry.principal === principal) challenges.delete(challenge);
    },
    close() {
      if (!closed) {
        closed = true;
        store.close();
      }
    },
    readHeading(token, sessionId) {
      return read(token, sessionId, 'heading');
    },
    readSpeed(token, sessionId) {
      return read(token, sessionId, 'speed');
    },
    negotiate(token, application, device) {
      const authError = credentialError(token, now());
      if (authError) return { error: authError };
      const error = negotiateObservation(application, device);
      if (error) return { error };
      const contractError = checkContract('negotiateMc32Observation', application, device);
      if (contractError) return { error: contractError };
      const principal = credentials.get(token).principal;
      const allowed = application.capabilities.filter(
        (kind) =>
          device.capabilities.includes(kind) &&
          grants.some(
            (g) =>
              g.principal === principal &&
              g.deviceId === device.deviceId &&
              g.sourceId === device.sourceId &&
              g.kind === kind &&
              g.capability === 'observe',
          ),
      );
      if (!allowed.length) return { error: 'UNAUTHORIZED' };
      pruneCredentials(lastNow);
      if (sessions.size >= 4096) return { error: 'SESSION_LIMIT' };
      const session = randomBytes(32).toString('hex');
      sessions.set(session, {
        token,
        deviceId: device.deviceId,
        sourceId: device.sourceId,
        version: application.version,
        allowed,
      });
      return { session };
    },
    admit(token, sample, sessionId) {
      const time = now();
      const authError = credentialError(token, time);
      if (authError) return authError;
      const session = typeof sessionId === 'string' ? sessions.get(sessionId) : undefined;
      if (!session || session.token !== token) return 'INVALID_SESSION';
      if (!sample || sample.deviceId !== session.deviceId || sample.sourceId !== session.sourceId)
        return 'IDENTITY_MISMATCH';
      if (sample.version !== session.version) return 'UNSUPPORTED_VERSION';
      if (!session.allowed.includes(sample.kind)) return 'UNSUPPORTED_CAPABILITY';
      const credential = credentials.get(token);
      const grant = grants.find(
        (g) =>
          g.principal === credential.principal &&
          g.deviceId === sample?.deviceId &&
          g.sourceId === sample?.sourceId &&
          g.kind === sample?.kind &&
          g.capability === 'observe',
      );
      if (!grant) return 'UNAUTHORIZED';
      const error = validateObservationShapeForTest(sample, {
        now: time,
        maxAgeMs: 60000,
        sources: new Set([grant.sourceId]),
        devices: new Set([grant.deviceId]),
        seenIds: new Set(),
        lastBySource: new Map(),
      });
      if (error) return error;
      const contractError = checkContract('validateMc32Observation', sample);
      if (contractError) return contractError;
      return store.admit(sample);
    },
  };
}
