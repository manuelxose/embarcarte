import assert from 'node:assert/strict';
import test from 'node:test';
import { readRoute, validWaypoint } from '../preview/landing/mc33-nav-model.ts';

test('route accepts bounded coordinates and rejects invalid local state', () => {
  const valid = { name: 'Harbour', lat: 42.24, lon: -8.72 };
  assert.equal(validWaypoint(valid), true);
  for (const invalid of [
    { ...valid, lat: 91 },
    { ...valid, lon: -181 },
    { ...valid, lat: NaN },
    { ...valid, lat: null },
    { ...valid, name: ' ' },
  ])
    assert.equal(validWaypoint(invalid), false);
  assert.deepEqual(readRoute(JSON.stringify([valid])), [valid]);
  assert.deepEqual(readRoute(JSON.stringify([valid, { ...valid, lon: 181 }])), []);
  assert.deepEqual(readRoute('{'), []);
  assert.deepEqual(readRoute(JSON.stringify([valid])), [valid]);
});
