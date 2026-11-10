// Isolated test integration only: no production issuer, transport or hardware consumer.
import { randomBytes } from 'node:crypto';
import { createReplayStore } from './mc32-replay-store.mjs';
import { validateObservationShapeForTest } from './mc32-observation.mjs';
import { negotiateObservation } from './mc32-negotiated-observation.mjs';

export function createTestIngestion(path, grants, now = Date.now) {
  const credentials = new Map();
  const sessions = new Map();
  let lastNow = 0;
  function credentialError(token, time) {
    if (!Number.isSafeInteger(time) || time < lastNow) return 'INVALID_CLOCK';
    lastNow = time;
    const credential = typeof token === 'string' ? credentials.get(token) : undefined;
    if (!credential) return 'INVALID_CREDENTIAL';
    if (credential.revoked) return 'REVOKED';
    if (!Number.isSafeInteger(credential.expiresAt) || credential.expiresAt <= time)
      return 'EXPIRED_CREDENTIAL';
    return null;
  }
  const store = createReplayStore(path);
  return {
    issue(principal, expiresAt) {
      const token = randomBytes(32).toString('hex');
      credentials.set(token, { principal, expiresAt, revoked: false });
      return token;
    },
    revoke(token) {
      const c = credentials.get(token);
      if (c) c.revoked = true;
    },
    close() {
      store.close();
    },
    readHeading(token, sessionId) {
      const error = credentialError(token, now());
      if (error) return { error };
      const session = typeof sessionId === 'string' ? sessions.get(sessionId) : undefined;
      if (!session || session.token !== token) return { error: 'INVALID_SESSION' };
      if (!session.allowed.includes('heading')) return { error: 'UNSUPPORTED_CAPABILITY' };
      const principal = credentials.get(token).principal;
      if (
        !grants.some(
          (g) =>
            g.principal === principal &&
            g.deviceId === session.deviceId &&
            g.sourceId === session.sourceId &&
            g.kind === 'heading' &&
            g.capability === 'observe',
        )
      )
        return { error: 'UNAUTHORIZED' };
      return { heading: store.readHeading(session.deviceId, session.sourceId) };
    },
    negotiate(token, application, device) {
      const authError = credentialError(token, now());
      if (authError) return { error: authError };
      const error = negotiateObservation(application, device);
      if (error) return { error };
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
      return store.admit(sample);
    },
  };
}
