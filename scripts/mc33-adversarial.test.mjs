import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mc33State } from '../preview/landing/mc33-state.ts';

test('GNSS loss does not erase ordering evidence or authorize old positions', () => {
  const state = new Mc33State();
  const previous = structuredClone(state.position);
  state.setScenario('GNSS_LOSS');
  assert.equal(state.position, null);
  assert.equal(state.acceptPosition({ ...previous, timestamp: '2026-01-01T11:59:58.000Z' }), false);
  assert.equal(state.position, null);
  assert.equal(state.acceptPosition({ ...previous, timestamp: state.clock }), true);
  assert.equal(state.positionStatus, 'CURRENT');
});

test('a position sample cannot overwrite authenticated motion measurements', () => {
  const state = new Mc33State();
  const sample = {
    heading: { value: 30, unit: 'deg', observedAt: state.clock },
    speed: { value: 5, unit: 'kn', observedAt: state.clock },
    provenance: {
      version: '1.0',
      deviceId: state.vessel,
      sourceId: 'mc33-synthetic-motion',
      capabilities: ['heading', 'speed'],
    },
  };
  assert.equal(state.acceptMotion(sample), true);
  const previous = structuredClone(state.position);
  assert.equal(
    state.acceptPosition({ ...previous, timestamp: state.clock, heading: 270, speed: 40 }),
    true,
  );
  assert.equal(state.position.heading, 30);
  assert.equal(state.position.speed, 5);
});

test('motion provenance rejects stale, future and missing capabilities without corruption', () => {
  const state = new Mc33State();
  const valid = {
    heading: { value: 30, unit: 'deg', observedAt: state.clock },
    speed: { value: 5, unit: 'kn', observedAt: state.clock },
    provenance: {
      version: '1.0',
      deviceId: state.vessel,
      sourceId: 'mc33-synthetic-motion',
      capabilities: ['heading', 'speed'],
    },
  };
  assert.equal(state.acceptMotion(valid), true);
  const previous = structuredClone(state.position);
  for (const invalid of [
    { ...valid, heading: { ...valid.heading, observedAt: '2025-12-31T00:00:00.000Z' } },
    { ...valid, speed: { ...valid.speed, observedAt: '2026-01-01T12:00:01.000Z' } },
    { ...valid, provenance: { ...valid.provenance, capabilities: ['heading'] } },
    { ...valid, provenance: { ...valid.provenance, deviceId: 'OTHER-VESSEL' } },
  ]) {
    assert.equal(state.acceptMotion(invalid), false);
    assert.deepEqual(state.position, previous);
  }
  assert.equal(state.acceptMotion(valid), true);
});

test('accepted forecasts are insulated from later input mutations', () => {
  const state = new Mc33State();
  const sample = {
    contract: 'mc33-demo-weather',
    version: 1,
    vessel: state.vessel,
    device: 'DEMO-DEVICE',
    session: 'DEMO-LOCAL',
    source: 'SIM-WEATHER',
    capability: 'weather',
    eventId: 'forecast-next',
    timestamp: state.clock,
    data: {
      area: 'Demo',
      issuedAt: state.clock,
      validUntil: '2026-01-02T00:00:00.000Z',
      periods: [{ validAt: state.clock, windSpeed: 10, windDirection: 90, unit: 'kn' }],
    },
  };
  assert.equal(state.acceptForecast(sample), true);
  sample.data.periods[0].windSpeed = 999;
  assert.equal(state.forecast.periods[0].windSpeed, 10);
});
