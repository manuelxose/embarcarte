import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMc33Snapshot } from './mc33-snapshot.mjs';
import { createMc34SessionRegistry } from './mc34-session-registry.mjs';
import { Mc35NavigationHealth } from '../preview/landing/mc35-navigation-health.ts';

test('admitted MC33 snapshot and session isolate loss, staleness and recovery', async () => {
  const contract = await import(
    pathToFileURL(
      resolve(
        process.env.MC32_OPEN_MARINE_PATH ?? '../open-marine-mc32',
        'marine-data-contract/dist/index.js',
      ),
    )
  );
  const snapshot = createMc33Snapshot(contract, () => Date.parse('2026-01-01T12:00:00.000Z'));
  const other = createMc33Snapshot(
    contract,
    () => Date.parse('2026-01-01T12:00:00.000Z'),
    'DEMO-VESSEL-02',
  );
  const session = snapshot.position.session;
  const vessel = snapshot.position.vessel;
  const registry = createMc34SessionRegistry(() => 1_000);
  assert.equal(registry.issue(session, vessel), true);
  assert.equal(registry.issue(other.position.session, other.position.vessel), true);
  const health = new Mc35NavigationHealth((s, v) => registry.valid(s, v));
  health.install(session, vessel, snapshot);
  health.install(other.position.session, other.position.vessel, other);
  assert.equal(health.read(session, vessel).gnss, true);
  assert.equal(health.read(session, vessel).headingFresh, true);
  assert.throws(() => health.apply(session, other.position.vessel, 'GNSS_LOSS'), /ACCESS_DENIED/);
  assert.throws(() => health.install(session, vessel, other), /INVALID_SNAPSHOT/);
  assert.equal(health.apply(session, vessel, 'GNSS_LOSS').gnss, false);
  assert.equal(health.read(other.position.session, other.position.vessel).gnss, true);
  assert.equal(health.apply(session, vessel, 'GNSS_RECOVERY').gnss, true);
  assert.equal(health.apply(session, vessel, 'AIS_STALE').headingFresh, false);
  assert.equal(health.read(session, vessel).gnss, false);
  assert.equal(health.apply(session, vessel, 'NORMAL_OPERATION').headingFresh, true);
  assert.equal(health.apply(session, vessel, 'OFFLINE_MODE').gnss, false);
  assert.equal(health.read(session, vessel).headingFresh, false);
  assert.equal(health.apply(session, vessel, 'NETWORK_RECOVERY').gnss, true);
  assert.throws(() => health.apply(session, vessel, 'UNKNOWN'), /INVALID_SCENARIO/);
  registry.revoke(session);
  assert.throws(() => health.read(session, vessel), /ACCESS_DENIED/);
  assert.equal(health.read(other.position.session, other.position.vessel).gnss, true);
});
