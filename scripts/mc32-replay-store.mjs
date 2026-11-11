// Test integration storage only; production identity and persistence remain unverified.
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { validateStoredObservation } from './mc32-observation.mjs';

export function createReplayStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS observations (
      device TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
      observed INTEGER NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (device, source, kind, id));
    CREATE TABLE IF NOT EXISTS processed_observations (
      device TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
      observation TEXT NOT NULL, PRIMARY KEY (device, source, kind, id));
    CREATE TABLE IF NOT EXISTS heading_state (
      device TEXT NOT NULL, source TEXT NOT NULL, degrees REAL NOT NULL,
      observed_at TEXT NOT NULL, PRIMARY KEY (device, source));`);
  return {
    close: () => db.close(),
    readHeading(device, source) {
      return (
        db
          .prepare(
            'SELECT degrees, observed_at AS observedAt FROM heading_state WHERE device=? AND source=?',
          )
          .get(device, source) ?? null
      );
    },
    readSpeed(device, source) {
      return (
        db
          .prepare(
            `SELECT json_extract(observation, '$.value') AS metersPerSecond,
                    json_extract(observation, '$.observedAt') AS observedAt
             FROM processed_observations WHERE device=? AND source=? AND kind='speed'
             ORDER BY json_extract(observation, '$.observedAt') DESC LIMIT 1`,
          )
          .get(device, source) ?? null
      );
    },
    cleanup(now, retentionMs) {
      if (
        !Number.isSafeInteger(now) ||
        !Number.isSafeInteger(retentionMs) ||
        retentionMs < 60000 ||
        !Number.isSafeInteger(now - retentionMs)
      )
        return 'INVALID_RETENTION';
      try {
        return db
          .prepare(
            `DELETE FROM observations WHERE observed < ? AND EXISTS (
          SELECT 1 FROM processed_observations p WHERE p.device=observations.device
          AND p.source=observations.source AND p.kind=observations.kind AND p.id=observations.id
        )`,
          )
          .run(now - retentionMs).changes;
      } catch {
        return 'STORAGE_FAILURE';
      }
    },
    admit(sample) {
      const validation = validateStoredObservation(sample);
      if (validation) return validation;
      const observed = Date.parse(sample?.observedAt);
      if (!Number.isFinite(observed) || new Date(observed).toISOString() !== sample?.observedAt)
        return 'INVALID_TIMESTAMP';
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
        const processed = db
          .prepare(
            'SELECT observation FROM processed_observations WHERE device=? AND source=? AND kind=? AND id=?',
          )
          .get(sample.deviceId, sample.sourceId, sample.kind, sample.id);
        if (processed) {
          const previous = JSON.parse(processed.observation);
          const previousPayload = createHash('sha256')
            .update(JSON.stringify(Object.fromEntries(Object.entries(previous).sort())))
            .digest('hex');
          db.exec('ROLLBACK');
          return previousPayload === payload ? 'DUPLICATE' : 'CONFLICT';
        }
        const latest = db
          .prepare(
            "SELECT MAX(json_extract(observation, '$.observedAt')) AS observed FROM processed_observations WHERE device=? AND source=? AND kind=?",
          )
          .get(sample.deviceId, sample.sourceId, sample.kind);
        if (latest.observed !== null && !Number.isFinite(Date.parse(latest.observed)))
          throw new Error('Invalid persisted timestamp');
        if (latest.observed !== null && observed <= Date.parse(latest.observed)) {
          db.exec('ROLLBACK');
          return 'OUT_OF_ORDER';
        }
        db.prepare('INSERT INTO observations VALUES (?, ?, ?, ?, ?, ?)').run(
          sample.deviceId,
          sample.sourceId,
          sample.kind,
          sample.id,
          observed,
          payload,
        );
        db.prepare('INSERT INTO processed_observations VALUES (?, ?, ?, ?, ?)').run(
          sample.deviceId,
          sample.sourceId,
          sample.kind,
          sample.id,
          JSON.stringify(sample),
        );
        if (sample.kind === 'heading') {
          db.prepare(
            `INSERT INTO heading_state VALUES (?, ?, ?, ?)
            ON CONFLICT(device, source) DO UPDATE SET degrees=excluded.degrees, observed_at=excluded.observed_at`,
          ).run(
            sample.deviceId,
            sample.sourceId,
            (sample.value * 180) / Math.PI,
            sample.observedAt,
          );
        }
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
