// Isolated test integration only: no production issuer, transport or hardware consumer.
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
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
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS observations (
      device TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
      observed INTEGER NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (device, source, kind, id));
    CREATE TABLE IF NOT EXISTS processed_observations (
      device TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
      observation TEXT NOT NULL, PRIMARY KEY (device, source, kind, id));`);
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
      db.close();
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
      const payload = createHash('sha256')
        .update(JSON.stringify(Object.fromEntries(Object.entries(sample).sort())))
        .digest('hex');
      try {
        db.exec('BEGIN IMMEDIATE');
        const existing = db
          .prepare(
            'SELECT payload FROM observations WHERE device=? AND source=? AND kind=? AND id=?',
          )
          .get(sample.deviceId, sample.sourceId, sample.kind, sample.id);
        if (existing) {
          db.exec('ROLLBACK');
          return existing.payload === payload ? 'DUPLICATE' : 'CONFLICT';
        }
        const latest = db
          .prepare(
            'SELECT MAX(observed) AS observed FROM observations WHERE device=? AND source=? AND kind=?',
          )
          .get(sample.deviceId, sample.sourceId, sample.kind);
        if (latest.observed !== null && Date.parse(sample.observedAt) <= latest.observed) {
          db.exec('ROLLBACK');
          return 'OUT_OF_ORDER';
        }
        db.prepare('INSERT INTO observations VALUES (?, ?, ?, ?, ?, ?)').run(
          sample.deviceId,
          sample.sourceId,
          sample.kind,
          sample.id,
          Date.parse(sample.observedAt),
          payload,
        );
        db.prepare('INSERT INTO processed_observations VALUES (?, ?, ?, ?, ?)').run(
          sample.deviceId,
          sample.sourceId,
          sample.kind,
          sample.id,
          JSON.stringify(sample),
        );
        db.exec('COMMIT');
        return 'ADMITTED';
      } catch {
        try {
          db.exec('ROLLBACK');
        } catch {
          /* no active transaction */
        }
        return 'STORAGE_FAILURE';
      }
    },
  };
}
