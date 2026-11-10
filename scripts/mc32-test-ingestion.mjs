// Isolated test integration only: no production issuer, transport or hardware consumer.
import { randomBytes } from 'node:crypto';
import { createReplayStore } from './mc32-replay-store.mjs';
import { validateObservationShapeForTest } from './mc32-observation.mjs';
import { negotiateObservation } from './mc32-negotiated-observation.mjs';

export function createTestIngestion(path, grants, now = Date.now) {
  const credentials = new Map();
  const sessions = new Map();
  function credentialError(token) {
    const credential = typeof token === 'string' ? credentials.get(token) : undefined;
    if (!credential) return 'INVALID_CREDENTIAL';
    if (credential.revoked) return 'REVOKED';
    if (!Number.isFinite(credential.expiresAt) || credential.expiresAt <= now())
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
    negotiate(token, application, device) {
      const authError = credentialError(token);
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
        allowed,
      });
      return { session };
    },
    admit(token, sample, sessionId) {
      const authError = credentialError(token);
      if (authError) return authError;
      const session = typeof sessionId === 'string' ? sessions.get(sessionId) : undefined;
      if (!session || session.token !== token) return 'INVALID_SESSION';
      if (!sample || sample.deviceId !== session.deviceId || sample.sourceId !== session.sourceId)
        return 'IDENTITY_MISMATCH';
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
        now: now(),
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
