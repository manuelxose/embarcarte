import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createTestIngestion as createIngestion } from './mc32-test-ingestion.mjs';
import { fixtureObservationContract } from './mc32-observation-fixture.mjs';
import { fixtureIdentityKeys, issueFixtureCredential } from './mc32-identity-fixture.mjs';
import { createReplayStore } from './mc32-replay-store.mjs';
import { validateObservation, validateObservationShapeForTest } from './mc32-observation.mjs';

const now = Date.parse('2026-01-01T00:00:01.000Z');
const createTestIngestion = (path, grants, clock, contract = fixtureObservationContract) => {
  const service = createIngestion(path, grants, clock, contract, fixtureIdentityKeys);
  return {
    ...service,
    issue: (principal, expiresAt) => issueFixtureCredential(service, principal, expiresAt),
  };
};
const sample = {
  version: '1.0',
  id: 'e1',
  deviceId: 'd1',
  sourceId: 's1',
  kind: 'heading',
  value: 1,
  unit: 'rad',
  observedAt: '2026-01-01T00:00:00.000Z',
};
const grants = [
  { principal: 'p1', deviceId: 'd1', sourceId: 's1', kind: 'heading', capability: 'observe' },
];
const admit = (service, token, observation) => {
  const application = { version: '1.0', capabilities: ['heading'] };
  const device = {
    deviceId: observation.deviceId,
    sourceId: observation.sourceId,
    versions: ['1.0'],
    capabilities: ['heading'],
  };
  const result = service.negotiate(token, application, device);
  return result.error ?? service.admit(token, observation, result.session);
};

test('consumer returns a consistent storage error without exposing database details', () => {
  const allGrants = [...grants, { ...grants[0], kind: 'speed' }];
  const service = createTestIngestion(':memory:', allGrants, () => now);
  const token = service.issue('p1', now + 10000);
  const device = {
    deviceId: 'd1',
    sourceId: 's1',
    versions: ['1.0'],
    capabilities: ['heading', 'speed'],
  };
  const { session } = service.negotiate(
    token,
    { version: '1.0', capabilities: ['heading', 'speed'] },
    device,
  );
  assert.equal(service.admit(token, sample, session), 'ADMITTED');
  assert.equal(service.readHeading(token, session).heading.degrees, 180 / Math.PI);
  service.close();
  assert.deepEqual(service.readHeading(token, session), { error: 'STORAGE_FAILURE' });
  assert.deepEqual(service.readSpeed(token, session), { error: 'STORAGE_FAILURE' });
  assert.equal(service.admit(token, { ...sample, id: 'next' }, session), 'STORAGE_FAILURE');
  assert.deepEqual(
    service.negotiate(token, { version: '1.0', capabilities: ['heading'] }, device),
    { error: 'STORAGE_FAILURE' },
  );
  assert.equal(service.challenge('p1'), null);
  assert.equal(service.issue('p1', now + 10000), null);
  assert.doesNotThrow(() => service.close());
});

test('storage faults do not leak details or commit partial observations', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-storage-fault-'));
  const path = join(dir, 'events.sqlite');
  const allGrants = [...grants, { ...grants[0], kind: 'speed' }];
  const service = createTestIngestion(path, allGrants, () => now);
  try {
    const token = service.issue('p1', now + 10000);
    const device = {
      deviceId: 'd1',
      sourceId: 's1',
      versions: ['1.0'],
      capabilities: ['heading', 'speed'],
    };
    const { session } = service.negotiate(
      token,
      { version: '1.0', capabilities: ['heading', 'speed'] },
      device,
    );
    assert.equal(service.admit(token, sample, session), 'ADMITTED');
    const db = new DatabaseSync(path);
    try {
      db.exec('DROP TABLE heading_state; DROP TABLE processed_observations');
      assert.deepEqual(service.readHeading(token, session), { error: 'STORAGE_FAILURE' });
      assert.deepEqual(service.readSpeed(token, session), { error: 'STORAGE_FAILURE' });
      assert.equal(service.admit(token, { ...sample, id: 'next' }, session), 'STORAGE_FAILURE');
      assert.equal(db.prepare('SELECT COUNT(*) AS total FROM observations').get().total, 1);
      db.exec(`CREATE TABLE IF NOT EXISTS processed_observations (
        device TEXT NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
        observation TEXT NOT NULL, PRIMARY KEY (device, source, kind, id));
        CREATE TABLE IF NOT EXISTS heading_state (
        device TEXT NOT NULL, source TEXT NOT NULL, degrees REAL NOT NULL,
        observed_at TEXT NOT NULL, PRIMARY KEY (device, source));`);
      assert.equal(service.admit(token, { ...sample, id: 'next' }, session), 'ADMITTED');
      assert.equal(service.readHeading(token, session).heading.degrees, 180 / Math.PI);
    } finally {
      db.close();
    }
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('speed consumer enforces grants, sessions, units and durable replay', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-speed-'));
  const path = join(dir, 'events.sqlite');
  const speedGrant = [
    { principal: 'p1', deviceId: 'd1', sourceId: 's1', kind: 'speed', capability: 'observe' },
  ];
  const speed = { ...sample, kind: 'speed', unit: 'm/s', value: 3.25 };
  const app = { version: '1.0', capabilities: ['speed'] };
  const device = { deviceId: 'd1', sourceId: 's1', versions: ['1.0'], capabilities: ['speed'] };
  let service = createTestIngestion(path, speedGrant, () => now);
  try {
    let token = service.issue('p1', now + 10000);
    let { session } = service.negotiate(token, app, device);
    const other = service.issue('p1', now + 10000);
    assert.equal(service.readSpeed(token, session).speed, null);
    assert.deepEqual(service.readSpeed(other, session), { error: 'INVALID_SESSION' });
    assert.deepEqual(service.readHeading(token, session), { error: 'UNSUPPORTED_CAPABILITY' });
    assert.equal(service.admit(token, { ...speed, unit: 'knots' }, session), 'UNSUPPORTED_UNIT');
    assert.equal(service.admit(token, speed, session), 'ADMITTED');
    assert.equal(service.readSpeed(token, session).speed.metersPerSecond, 3.25);
    assert.equal(service.admit(token, { ...speed, value: 5 }, session), 'CONFLICT');
    assert.equal(service.readSpeed(token, session).speed.metersPerSecond, 3.25);
    assert.equal(service.admit(token, speed, session), 'DUPLICATE');
    service.close();
    service = createTestIngestion(path, speedGrant, () => now);
    token = service.issue('p1', now + 10000);
    ({ session } = service.negotiate(token, app, device));
    assert.equal(service.admit(token, speed, session), 'DUPLICATE');
    assert.equal(service.readSpeed(token, session).speed.metersPerSecond, 3.25);
    speedGrant[0].capability = 'other';
    assert.deepEqual(service.readSpeed(token, session), { error: 'UNAUTHORIZED' });
    speedGrant[0].capability = 'observe';
    assert.equal(service.readSpeed(token, session).speed.metersPerSecond, 3.25);
    service.revoke(token);
    assert.deepEqual(service.readSpeed(token, session), { error: 'REVOKED' });
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('shared observation contract is enforced at admission and negotiation boundaries', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-contract-boundary-'));
  let negotiation = null;
  let validation = null;
  const contract = {
    negotiateMc32Observation: () => negotiation,
    validateMc32Observation: () => validation,
  };
  assert.throws(
    () => createIngestion(join(dir, 'unused.sqlite'), grants, () => now),
    /Invalid observation contract/,
  );
  const service = createTestIngestion(join(dir, 'events.sqlite'), grants, () => now, contract);
  try {
    const token = service.issue('p1', now + 10000);
    const app = { version: '1.0', capabilities: ['heading'] };
    const device = { deviceId: 'd1', sourceId: 's1', versions: ['1.0'], capabilities: ['heading'] };
    negotiation = 'INCOMPATIBLE_VERSION';
    assert.deepEqual(service.negotiate(token, app, device), { error: 'INCOMPATIBLE_VERSION' });
    negotiation = null;
    const { session } = service.negotiate(token, app, device);
    validation = 'INVALID_CONTRACT';
    assert.equal(service.admit(token, sample, session), 'INVALID_CONTRACT');
    assert.equal(service.readHeading(token, session).heading, null);
    validation = null;
    assert.equal(service.admit(token, sample, session), 'ADMITTED');
    validation = Promise.resolve(null);
    assert.equal(service.admit(token, { ...sample, id: 'e2' }, session), 'CONTRACT_ERROR');
    validation = null;
    assert.equal(
      service.admit(
        token,
        { ...sample, id: 'e2', observedAt: '2026-01-01T00:00:01.000Z' },
        session,
      ),
      'ADMITTED',
    );
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('direct replay store rejects corrupt observation mutations before recording', () => {
  for (const [mutation, expected] of [
    [{ version: '2.0' }, 'UNSUPPORTED_VERSION'],
    [{ unit: 'degrees' }, 'UNSUPPORTED_UNIT'],
    [{ value: NaN }, 'INVALID_VALUE'],
    [{ sourceId: '' }, 'UNKNOWN_SOURCE'],
    [{ id: 'x'.repeat(129) }, 'INVALID_ID'],
    [{ deviceId: 'x'.repeat(129) }, 'UNKNOWN_DEVICE'],
    [{ observedAt: 'invalid' }, 'INVALID_TIMESTAMP'],
    [{ extra: 1 }, 'UNKNOWN_FIELD'],
  ]) {
    const store = createReplayStore(':memory:');
    try {
      const next = { ...sample, id: 'e2', value: 2, observedAt: '2026-01-01T00:00:01.000Z' };
      assert.equal(store.admit(sample), 'ADMITTED');
      assert.equal(store.admit({ ...next, ...mutation }), expected);
      assert.equal(store.readHeading('d1', 's1').degrees, 180 / Math.PI);
      assert.equal(store.admit(next), 'ADMITTED');
      assert.equal(store.readHeading('d1', 's1').degrees, 360 / Math.PI);
    } finally {
      store.close();
    }
  }
});

test('cleanup retains durable replay and ordering evidence across restart', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-retention-'));
  const path = join(dir, 'events.sqlite');
  let store = createReplayStore(path);
  try {
    assert.equal(store.admit(sample), 'ADMITTED');
    assert.equal(store.admit({ ...sample, observedAt: 'invalid' }), 'INVALID_TIMESTAMP');
    assert.equal(store.cleanup(NaN, 60000), 'INVALID_RETENTION');
    assert.equal(store.cleanup(now + 60000, 59999), 'INVALID_RETENTION');
    assert.equal(store.cleanup(Date.parse(sample.observedAt) + 60000, 60000), 0);
    assert.equal(store.cleanup(Date.parse(sample.observedAt) + 60001, 60000), 1);
    store.close();
    store = createReplayStore(path);
    assert.equal(store.readHeading('d1', 's1').degrees, 180 / Math.PI);
    assert.equal(store.admit(sample), 'DUPLICATE');
    assert.equal(store.admit({ ...sample, value: 2 }), 'CONFLICT');
    assert.equal(store.admit({ ...sample, id: 'other' }), 'OUT_OF_ORDER');
    assert.equal(
      store.admit({ ...sample, id: 'new', observedAt: '2026-01-01T00:00:01.000Z' }),
      'ADMITTED',
    );
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('invalid and rolled-back clocks cannot revive credentials', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-clock-'));
  let time = now;
  const service = createTestIngestion(join(dir, 'events.sqlite'), grants, () => time);
  try {
    const token = service.issue('p1', now + 1000);
    time = NaN;
    assert.equal(admit(service, token, sample), 'INVALID_CLOCK');
    time = now + 1000;
    assert.equal(admit(service, token, sample), 'EXPIRED_CREDENTIAL');
    time = now;
    assert.equal(admit(service, token, sample), 'INVALID_CLOCK');
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('admission uses the same validated instant for credential and freshness', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-sequential-clock-'));
  let calls = 0;
  const service = createTestIngestion(join(dir, 'events.sqlite'), grants, () => {
    calls++;
    return calls < 5 ? now : now - 60000;
  });
  try {
    const token = service.issue('p1', now + 1000);
    const application = { version: '1.0', capabilities: ['heading'] };
    const device = { deviceId: 'd1', sourceId: 's1', versions: ['1.0'], capabilities: ['heading'] };
    const { session } = service.negotiate(token, application, device);
    assert.equal(service.admit(token, sample, session), 'ADMITTED');
    assert.equal(calls, 4);
    assert.equal(service.admit(token, sample, session), 'INVALID_CLOCK');
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('heading projection reads enforce session, credential and grant scope', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-read-scope-'));
  const mutableGrants = grants.map((grant) => ({ ...grant }));
  let time = now;
  const service = createTestIngestion(join(dir, 'events.sqlite'), mutableGrants, () => time);
  try {
    const token = service.issue('p1', now + 1000);
    const other = service.issue('p1', now + 1000);
    const application = { version: '1.0', capabilities: ['heading'] };
    const device = { deviceId: 'd1', sourceId: 's1', versions: ['1.0'], capabilities: ['heading'] };
    const { session } = service.negotiate(token, application, device);
    assert.equal(service.admit(token, sample, session), 'ADMITTED');
    assert.equal(service.readHeading(token, session).heading.degrees, 180 / Math.PI);
    assert.deepEqual(service.readHeading(other, session), { error: 'INVALID_SESSION' });
    mutableGrants[0].sourceId = 'other';
    assert.deepEqual(service.readHeading(token, session), { error: 'UNAUTHORIZED' });
    mutableGrants[0].sourceId = 's1';
    service.revoke(token);
    assert.deepEqual(service.readHeading(token, session), { error: 'REVOKED' });
    time += 1000;
    assert.deepEqual(service.readHeading(other, session), { error: 'EXPIRED_CREDENTIAL' });
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('test-only authenticated admission and durable replay', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-'));
  const path = join(dir, 'events.sqlite');
  let service = createTestIngestion(path, grants, () => now);
  try {
    let token = service.issue('p1', now + 10000);
    assert.equal(validateObservation(sample, { authenticated: true }), 'INGESTION_DISABLED');
    assert.equal(admit(service, { authenticated: true }, sample), 'INVALID_CREDENTIAL');
    assert.equal(admit(service, 'invalid', sample), 'INVALID_CREDENTIAL');
    assert.equal(service.issue('p1', now), null);
    const revoked = service.issue('p1', now + 10000);
    service.revoke(revoked);
    assert.equal(admit(service, revoked, sample), 'REVOKED');
    assert.equal(admit(service, token, { ...sample, deviceId: 'd2' }), 'UNAUTHORIZED');
    assert.equal(admit(service, token, { ...sample, sourceId: 's2' }), 'UNAUTHORIZED');
    assert.equal(admit(service, token, { ...sample, unit: 'degrees' }), 'UNSUPPORTED_UNIT');
    assert.equal(admit(service, token, sample), 'ADMITTED');
    assert.equal(admit(service, token, sample), 'DUPLICATE');
    assert.equal(admit(service, token, { ...sample, value: 2 }), 'CONFLICT');
    assert.equal(admit(service, token, { ...sample, id: 'e2' }), 'OUT_OF_ORDER');
    service.close();
    service = createTestIngestion(path, grants, () => now);
    token = service.issue('p1', now + 10000);
    assert.equal(admit(service, token, sample), 'DUPLICATE');
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('format validation retains malformed and freshness coverage', () => {
  const context = {
    now,
    maxAgeMs: 2000,
    sources: new Set(['s1']),
    devices: new Set(['d1']),
    seenIds: new Set(),
    lastBySource: new Map(),
  };
  assert.equal(validateObservationShapeForTest(sample, context), null);
  for (const [change, code] of [
    [{ version: '2.0' }, 'UNSUPPORTED_VERSION'],
    [{ sourceId: 'unknown' }, 'UNKNOWN_SOURCE'],
    [{ deviceId: 'unknown' }, 'UNKNOWN_DEVICE'],
    [{ unit: 'degrees' }, 'UNSUPPORTED_UNIT'],
    [{ value: NaN }, 'INVALID_VALUE'],
    [{ observedAt: '2026-02-30T00:00:00.000Z' }, 'INVALID_TIMESTAMP'],
    [{ observedAt: '2026-01-01T00:00:02.000Z' }, 'FUTURE'],
    [{ observedAt: '2025-12-31T23:59:00.000Z' }, 'STALE'],
    [{ extra: true }, 'UNKNOWN_FIELD'],
  ]) {
    assert.equal(validateObservationShapeForTest({ ...sample, ...change }, context), code);
  }
  assert.equal(
    validateObservationShapeForTest(sample, { ...context, now: NaN }),
    'INVALID_CONTEXT',
  );
  assert.equal(
    validateObservationShapeForTest(sample, { ...context, maxAgeMs: NaN }),
    'INVALID_CONTEXT',
  );
  assert.equal(
    validateObservationShapeForTest(sample, { ...context, seenIds: new Set([sample.id]) }),
    'DUPLICATE',
  );
  assert.equal(
    validateObservationShapeForTest(sample, {
      ...context,
      lastBySource: new Map([['d1:s1:heading', Date.parse(sample.observedAt)]]),
    }),
    'OUT_OF_ORDER',
  );
  const { unit, ...missing } = sample;
  assert.equal(validateObservationShapeForTest(missing, context), 'MISSING_FIELD');
});

test('separate processes serialize competing deliveries', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-race-'));
  const path = join(dir, 'events.sqlite');
  const setup = createTestIngestion(path, grants, () => now);
  setup.close();
  const run = () =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [
        fileURLToPath(new URL('./mc32-ingestion-worker.mjs', import.meta.url)),
        path,
      ]);
      let output = '';
      let errors = '';
      child.stdout.on('data', (data) => {
        output += data;
      });
      child.stderr.on('data', (data) => {
        errors += data;
      });
      child.on('error', reject);
      child.on('close', (code) =>
        code === 0 ? resolve(output.trim()) : reject(new Error(errors)),
      );
    });
  try {
    assert.deepEqual((await Promise.all([run(), run()])).sort(), ['ADMITTED', 'DUPLICATE']);
    const db = new DatabaseSync(path);
    try {
      assert.equal(
        db.prepare('SELECT COUNT(*) AS count FROM processed_observations').get().count,
        1,
      );
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('transaction rolls back when the simulated consumer fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-rollback-'));
  const path = join(dir, 'events.sqlite');
  const service = createTestIngestion(path, grants, () => now);
  const db = new DatabaseSync(path);
  try {
    db.exec(
      "CREATE TRIGGER fail_effect BEFORE INSERT ON heading_state BEGIN SELECT RAISE(ABORT, 'injected failure'); END",
    );
    const token = service.issue('p1', now + 10000);
    assert.equal(admit(service, token, sample), 'STORAGE_FAILURE');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM observations').get().count, 0);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM processed_observations').get().count, 0);
    db.exec('DROP TRIGGER fail_effect');
    assert.equal(admit(service, token, sample), 'ADMITTED');
    assert.equal(db.prepare('SELECT degrees FROM heading_state').get().degrees, 180 / Math.PI);
  } finally {
    db.close();
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('event identity is scoped by device and stream and stale data fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-scope-'));
  const path = join(dir, 'events.sqlite');
  const service = createTestIngestion(
    path,
    [...grants, { ...grants[0], deviceId: 'd2' }, { ...grants[0], sourceId: 's2' }],
    () => now,
  );
  try {
    const token = service.issue('p1', now + 10000);
    assert.equal(admit(service, token, sample), 'ADMITTED');
    assert.equal(admit(service, token, { ...sample, deviceId: 'd2' }), 'ADMITTED');
    assert.equal(admit(service, token, { ...sample, sourceId: 's2' }), 'ADMITTED');
    assert.equal(
      admit(service, token, { ...sample, id: 'stale', observedAt: '2025-12-31T23:58:00.000Z' }),
      'STALE',
    );
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('process interruption rolls back an unfinished admission', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-interrupted-'));
  const path = join(dir, 'events.sqlite');
  const setup = createTestIngestion(path, grants, () => now);
  setup.close();
  const child = spawn(process.execPath, [
    fileURLToPath(new URL('./mc32-interrupted-worker.mjs', import.meta.url)),
    path,
  ]);
  try {
    await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.stdout.once('data', (data) =>
        data.toString().includes('READY') ? resolve() : reject(new Error('worker did not start')),
      );
      child.once('exit', (code) => reject(new Error(`worker exited early: ${code}`)));
    });
    const exited = new Promise((resolve) => child.once('exit', resolve));
    child.kill();
    await exited;
    const service = createTestIngestion(path, grants, () => now);
    try {
      assert.equal(admit(service, service.issue('p1', now + 10000), sample), 'ADMITTED');
    } finally {
      service.close();
    }
  } finally {
    child.kill();
    rmSync(dir, { recursive: true, force: true });
  }
});
