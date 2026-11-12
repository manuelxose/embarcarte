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
  assert.equal(registry.issue(first), false);
  time += 1000;
  assert.equal(registry.issue(second), true);
  assert.equal(registry.valid(first), true);
  assert.equal(registry.valid(second), true);
  time = 1000 + 1_800_000;
  assert.equal(registry.valid(first), false);
  assert.equal(registry.valid(second), true);
  time += 1000;
  assert.equal(registry.valid(second), false);
});
