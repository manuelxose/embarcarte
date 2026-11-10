// Test integration storage only; production identity and persistence remain unverified.
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export function createReplayStore(path) {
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
    close: () => db.close(),
    admit(sample) {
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
