import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestIngestion } from './mc32-test-ingestion.mjs';
import { fixtureObservationContract } from './mc32-observation-fixture.mjs';
import { fixtureIdentityKeys, issueFixtureCredential } from './mc32-identity-fixture.mjs';
import { negotiateObservation } from './mc32-negotiated-observation.mjs';

const app = { version: '1.0', capabilities: ['heading'] };
const device = {
  deviceId: 'd1',
  sourceId: 's1',
  versions: ['1.0'],
  capabilities: ['heading', 'speed'],
};
const now = Date.parse('2026-01-01T00:00:01.000Z');
const observation = {
  version: '1.0',
  id: 'e1',
  deviceId: 'd1',
  sourceId: 's1',
  kind: 'heading',
  value: 1,
  unit: 'rad',
  observedAt: '2026-01-01T00:00:00.000Z',
};

test('version and capabilities negotiate conservatively', () => {
  assert.equal(negotiateObservation(app, device), null);
  assert.equal(negotiateObservation({ ...app, version: '1.1' }, device), 'INCOMPATIBLE_VERSION');
  assert.equal(negotiateObservation(app, { ...device, versions: ['2.0'] }), 'INCOMPATIBLE_VERSION');
  assert.equal(
    negotiateObservation({ ...app, capabilities: ['drive'] }, device),
    'UNKNOWN_CAPABILITY',
  );
  assert.equal(
    negotiateObservation(
      { ...app, capabilities: ['speed'] },
      { ...device, capabilities: ['heading'] },
    ),
    'NO_COMMON_CAPABILITY',
  );
  assert.equal(negotiateObservation(app, { ...device, extra: true }), 'MALFORMED_NEGOTIATION');
  assert.equal(negotiateObservation(app, { ...device, versions: [null] }), 'MALFORMED_NEGOTIATION');
  for (const versions of [['1.0', 'invalid'], ['1.0', '1.0'], ['01.0'], ['1.0', '1'.repeat(100)]]) {
    assert.equal(negotiateObservation(app, { ...device, versions }), 'MALFORMED_NEGOTIATION');
    assert.equal(negotiateObservation(app, device), null);
  }
  assert.equal(negotiateObservation({ ...app, version: '1' }, device), 'MALFORMED_NEGOTIATION');
  assert.equal(negotiateObservation(app, device), null);
});

test('negotiated consumer still enforces credential, identity, format, freshness and replay', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mc32-contract-'));
  const service = createTestIngestion(
    join(dir, 'events.sqlite'),
    [{ principal: 'p', deviceId: 'd1', sourceId: 's1', kind: 'heading', capability: 'observe' }],
    () => now,
    fixtureObservationContract,
    fixtureIdentityKeys,
  );
  try {
    const token = issueFixtureCredential(service, 'p', now + 10000);
    const admit = (credential, sample, manifest = device) => {
      const result = service.negotiate(credential, app, manifest);
      return result.error ?? service.admit(credential, sample, result.session);
    };
    const { session } = service.negotiate(token, app, device);
    assert.equal(service.admit(token, observation), 'INVALID_SESSION');
    assert.equal(service.admit(token, observation, { session }), 'INVALID_SESSION');
    assert.equal(
      service.admit(issueFixtureCredential(service, 'p', now + 10000), observation, session),
      'INVALID_SESSION',
    );
    assert.equal(
      service.negotiate(token, { ...app, version: '2.0' }, device).error,
      'INCOMPATIBLE_VERSION',
    );
    const revoked = issueFixtureCredential(service, 'p', now + 10000);
    const revokedSession = service.negotiate(revoked, app, device).session;
    service.revoke(revoked);
    assert.equal(service.admit(revoked, observation, revokedSession), 'REVOKED');
    assert.equal(admit('forged', observation), 'INVALID_CREDENTIAL');
    assert.equal(admit(token, { ...observation, deviceId: 'd2' }), 'IDENTITY_MISMATCH');
    assert.equal(
      admit(token, { ...observation, kind: 'speed', unit: 'm/s' }),
      'UNSUPPORTED_CAPABILITY',
    );
    assert.equal(admit(token, { ...observation, version: '2.0' }), 'UNSUPPORTED_VERSION');
    assert.equal(admit(token, { ...observation, value: NaN }), 'INVALID_VALUE');
    assert.equal(admit(token, { ...observation, observedAt: '2025-12-31T23:58:00.000Z' }), 'STALE');
    assert.equal(admit(token, observation), 'ADMITTED');
    assert.equal(admit(token, observation), 'DUPLICATE');
    assert.equal(
      admit(token, { ...observation, deviceId: 'd2' }, { ...device, deviceId: 'd2' }),
      'UNAUTHORIZED',
    );
  } finally {
    service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
