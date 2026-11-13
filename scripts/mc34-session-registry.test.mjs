import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc34SessionRegistry } from './mc34-session-registry.mjs';

test('only issued preview capabilities are accepted and each expires independently', () => {
  let time = 1000;
  const registry = createMc34SessionRegistry(() => time);
  const first = 'a'.repeat(64);
  const second = 'b'.repeat(64);
  assert.equal(registry.valid(first), false);
  assert.equal(registry.issue('fake'), false);
  assert.equal(registry.issue(first), true);
  assert.equal(registry.expiresAt(first), 1000 + 1_800_000);
  assert.equal(registry.issue(first), false);
  time += 1000;
  assert.equal(registry.issue(second), true);
  assert.equal(registry.valid(first), true);
  assert.equal(registry.valid(second), true);
  time = 1000 + 1_800_000;
  assert.equal(registry.valid(first), false);
  assert.equal(registry.expiresAt(first), null);
  assert.equal(registry.valid(second), true);
  time += 1000;
  assert.equal(registry.valid(second), false);
});

test('preview sessions bind to a synthetic vessel and can be revoked', () => {
  const registry = createMc34SessionRegistry(() => 1000);
  const session = 'c'.repeat(64);
  assert.equal(registry.issue(session, 'REAL-VESSEL'), false);
  assert.equal(registry.issue(session, 'DEMO-VESSEL-02'), true);
  assert.equal(registry.valid(session), true);
  assert.equal(registry.valid(session, 'DEMO-VESSEL-01'), false);
  assert.equal(registry.valid(session, 'DEMO-VESSEL-02'), true);
  assert.equal(registry.vesselFor(session), 'DEMO-VESSEL-02');
  assert.equal(registry.revoke(session), true);
  assert.equal(registry.valid(session), false);
  assert.equal(registry.vesselFor(session), null);
});

test('expired session never resolves a vessel', () => {
  let now = 1000;
  const registry = createMc34SessionRegistry(() => now);
  const session = 'd'.repeat(64);
  assert.equal(registry.issue(session, 'DEMO-VESSEL-02'), true);
  now += 1800000;
  assert.equal(registry.vesselFor(session), null);
  assert.equal(registry.vesselFor('unknown'), null);
});
