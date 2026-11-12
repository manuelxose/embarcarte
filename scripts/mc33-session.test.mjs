import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMc33Session } from './mc33-session.mjs';

test('signed synthetic session rejects mutations, replay and expiry without consuming valid state', () => {
  let clock = Date.parse('2026-01-01T12:00:00.000Z');
  const service = createMc33Session({
    now: () => clock,
    validators: { position: (data) => data.lat >= -90 && data.lat <= 90 },
  });
  const timestamp = new Date(clock).toISOString();
  const valid = service.emit('position', { lat: 42 }, 'one', timestamp);
  assert.equal(
    service.admit({ ...valid, payload: { ...valid.payload, vessel: 'other' } }).error,
    'INVALID_SIGNATURE',
  );
  assert.equal(
    service.admit(service.emit('position', { lat: 100 }, 'bad', timestamp)).error,
    'INVALID_DATA',
  );
  assert.equal(service.admit(valid).accepted.data.lat, 42);
  assert.equal(service.admit(valid).error, 'DUPLICATE');
  assert.equal(
    service.admit(service.emit('position', { lat: 43 }, 'one', timestamp)).error,
    'CONFLICTING_DUPLICATE',
  );
  clock += 60_000;
  assert.equal(
    service.admit(service.emit('position', { lat: 42 }, 'two', new Date(clock).toISOString()))
      .error,
    'EXPIRED_SESSION',
  );
});

test('all families share one session and another session cannot admit its messages', () => {
  let clock = Date.parse('2026-01-01T12:00:00.000Z');
  const validators = Object.fromEntries(
    ['position', 'ais', 'weather', 'motion'].map((kind) => [kind, (data) => data.valid === true]),
  );
  const first = createMc33Session({ now: () => clock, validators });
  const other = createMc33Session({ now: () => clock, validators });
  const time = new Date(clock).toISOString();
  for (const kind of Object.keys(validators)) {
    const event = first.emit(kind, { valid: true }, kind, time);
    assert.equal(other.admit(event).error, 'INVALID_SIGNATURE');
    assert.equal(first.admit(event).accepted.capability, kind);
  }
  clock += 1;
  const older = first.emit('ais', { valid: true }, 'older', time);
  assert.equal(first.admit(older).error, 'OUT_OF_ORDER');
  const recovered = first.emit('ais', { valid: true }, 'recovered', new Date(clock).toISOString());
  assert.equal(first.admit(recovered).accepted.capability, 'ais');
});

test('validator failure is rejected without consuming a valid later event', () => {
  const now = () => Date.parse('2026-01-01T12:00:00.000Z');
  const service = createMc33Session({
    now,
    validators: {
      position: (data) => {
        if (data.crash) throw new Error('bad fixture');
        return data.lat === 42;
      },
    },
  });
  const stamp = new Date(now()).toISOString();
  assert.equal(
    service.admit(service.emit('position', { crash: true }, 'bad', stamp)).error,
    'INVALID_DATA',
  );
  assert.equal(
    service.admit(service.emit('position', { lat: 42 }, 'good', stamp)).accepted.data.lat,
    42,
  );
});
