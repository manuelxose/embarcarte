import { strict as assert } from 'node:assert';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createTestIngestion } from './mc32-test-ingestion.mjs';
import { fixtureObservationContract } from './mc32-observation-fixture.mjs';

test('isolated issuer requires per-principal proof, freshness and single-use challenges', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-identity-'));
  const path = join(dir, 'events.sqlite');
  const keyA = randomBytes(32);
  const keyB = randomBytes(32);
  const keys = new Map([
    ['a', keyA],
    ['b', keyB],
  ]);
  const grants = ['a', 'b'].map((principal) => ({
    principal,
    deviceId: principal,
    sourceId: 'source',
    kind: 'heading',
    capability: 'observe',
  }));
  let time = 1_000_000;
  const create = () =>
    createTestIngestion(path, grants, () => time, fixtureObservationContract, keys);
  const sign = (key, principal, challenge, expiry) =>
    createHmac('sha256', key)
      .update('mc32-issue-v1\0')
      .update(principal)
      .update('\0')
      .update(challenge)
      .update('\0')
      .update(String(expiry))
      .digest();
  const app = { version: '1.0', capabilities: ['heading'] };
  const device = (deviceId) => ({
    deviceId,
    sourceId: 'source',
    versions: ['1.0'],
    capabilities: ['heading'],
  });
  assert.throws(
    () => createTestIngestion(path, grants, () => time, fixtureObservationContract),
    /identity keys/,
  );
  assert.throws(
    () =>
      createTestIngestion(
        path,
        grants,
        () => time,
        fixtureObservationContract,
        new Map([
          ['a', keyA],
          ['b', keyA],
        ]),
      ),
    /identity keys/,
  );
  let service = create();
  try {
    assert.equal(service.challenge('unknown'), null);
    assert.equal(service.issue('a', time + 10000), null);
    const challenge = service.challenge('a');
    const signature = sign(keyA, 'a', challenge, time + 10000);
    assert.equal(service.issue('b', time + 10000, challenge, signature), null);
    assert.equal(
      service.issue('a', time + 10000, challenge, sign(keyB, 'a', challenge, time + 10000)),
      null,
    );
    assert.equal(service.issue('a', time + 10001, challenge, signature), null);
    assert.equal(service.issue('a', time, challenge, sign(keyA, 'a', challenge, time)), null);
    assert.equal(
      service.issue('a', time + 60001, challenge, sign(keyA, 'a', challenge, time + 60001)),
      null,
    );
    const token = service.issue('a', time + 10000, challenge, signature);
    assert.ok(token);
    assert.equal(service.issue('a', time + 10000, challenge, signature), null);
    assert.ok(service.negotiate(token, app, device('a')).session);
    assert.equal(service.negotiate(token, app, device('b')).error, 'UNAUTHORIZED');
    const challengeB = service.challenge('b');
    const tokenB = service.issue(
      'b',
      time + 10000,
      challengeB,
      sign(keyB, 'b', challengeB, time + 10000),
    );
    assert.ok(service.negotiate(tokenB, app, device('b')).session);
    const pendingB = service.challenge('b');
    service.revokeIdentity('b');
    assert.equal(service.challenge('b'), null);
    assert.equal(
      service.issue('b', time + 10000, pendingB, sign(keyB, 'b', pendingB, time + 10000)),
      null,
    );
    assert.equal(service.negotiate(tokenB, app, device('b')).error, 'REVOKED');
    assert.ok(service.negotiate(token, app, device('a')).session);
    const stale = service.challenge('a');
    const staleSignature = sign(keyA, 'a', stale, time + 100000);
    time += 30000;
    assert.equal(service.issue('a', time + 70000, stale, staleSignature), null);
    const fresh = service.challenge('a');
    const freshSignature = sign(keyA, 'a', fresh, time + 10000);
    assert.ok(service.issue('a', time + 10000, fresh, freshSignature));
    const beforeRestart = service.challenge('a');
    const beforeRestartSignature = sign(keyA, 'a', beforeRestart, time + 10000);
    service.close();
    service = create();
    assert.equal(service.issue('a', time + 10000, beforeRestart, beforeRestartSignature), null);
    const freshAfterRestart = service.challenge('a');
    assert.ok(
      service.issue(
        'a',
        time + 10000,
        freshAfterRestart,
        sign(keyA, 'a', freshAfterRestart, time + 10000),
      ),
    );
    const held = service.challenge('a');
    time -= 1;
    assert.equal(service.issue('a', time + 10001, held, sign(keyA, 'a', held, time + 10001)), null);
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('challenge capacity is bounded and recovers after expiry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-challenges-'));
  let time = 1_000_000;
  const key = randomBytes(32);
  const otherKey = randomBytes(32);
  const service = createTestIngestion(
    join(dir, 'db.sqlite'),
    [{ principal: 'a' }, { principal: 'b' }],
    () => time,
    fixtureObservationContract,
    new Map([
      ['a', key],
      ['b', otherKey],
    ]),
  );
  try {
    for (let i = 0; i < 64; i++) assert.ok(service.challenge('a'));
    assert.equal(service.challenge('a'), null);
    assert.ok(service.challenge('b'));
    time += 30000;
    const challenge = service.challenge('a');
    assert.ok(challenge);
    const expiry = time + 10000;
    const signature = createHmac('sha256', key)
      .update(`mc32-issue-v1\0a\0${challenge}\0${expiry}`)
      .digest();
    assert.ok(service.issue('a', expiry, challenge, signature));
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('global challenge and credential limits recover when entries expire', () => {
  let time = 1_000_000;
  const keys = new Map(Array.from({ length: 17 }, (_, i) => [`p${i}`, randomBytes(32)]));
  const grants = [...keys.keys()].map((principal) => ({ principal }));
  const service = createTestIngestion(
    ':memory:',
    grants,
    () => time,
    fixtureObservationContract,
    keys,
  );
  try {
    for (let i = 0; i < 16; i++) for (let j = 0; j < 64; j++) assert.ok(service.challenge(`p${i}`));
    assert.equal(service.challenge('p16'), null);
    time += 30000;
    assert.ok(service.challenge('p16'));
    const key = keys.get('p0');
    const issue = () => {
      const challenge = service.challenge('p0');
      assert.ok(challenge);
      const expiresAt = time + 1000;
      const signature = createHmac('sha256', key)
        .update(`mc32-issue-v1\0p0\0${challenge}\0${expiresAt}`)
        .digest();
      return service.issue('p0', expiresAt, challenge, signature);
    };
    for (let i = 0; i < 1024; i++) assert.ok(issue());
    assert.equal(issue(), null);
    time += 1000;
    assert.ok(issue());
  } finally {
    service.close();
  }
});
