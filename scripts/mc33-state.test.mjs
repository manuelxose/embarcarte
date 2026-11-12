import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mc33State } from '../preview/landing/mc33-state.ts';

test('invalid positions do not replace valid data and valid data recovers', () => {
  const state = new Mc33State();
  const original = structuredClone(state.position);
  for (const mutation of [
    { lat: 91 },
    { lon: -181 },
    { source: '' },
    { timestamp: 'invalid' },
    { timestamp: '2026-01-01T11:58:00.000Z' },
    { heading: 360 },
    { speed: -1 },
  ]) {
    assert.equal(state.acceptPosition({ ...original, ...mutation }), false);
    assert.deepEqual(state.position, original);
  }
  assert.equal(state.acceptPosition({ ...original, timestamp: state.clock }), true);
  assert.equal(state.lastRejection, null);
  state.setScenario('GNSS_LOSS');
  assert.equal(state.position, null);
  state.setScenario('GNSS_RECOVERY');
  assert.equal(state.position, null);
});

test('shared demo scenarios degrade and recover without silently retaining current status', () => {
  const state = new Mc33State();
  state.setScenario('AIS_STALE');
  assert.equal(state.targets[0].status, 'stale');
  state.setScenario('WEATHER_EXPIRED');
  assert.equal(state.weatherStatus, 'stale');
  state.setScenario('OFFLINE_MODE');
  assert.equal(state.offline, true);
  assert.equal(state.positionStatus, 'STALE');
  state.setScenario('NETWORK_RECOVERY');
  assert.equal(state.offline, false);
  assert.equal(state.positionStatus, 'STALE');
  assert.equal(state.targets[0].status, 'stale');
  assert.equal(state.weatherStatus, 'stale');
  const acceptedTargets = structuredClone(state.targets);
  state.setScenario('INCOMPATIBLE_CONTRACT');
  assert.equal(state.lastRejection, 'INCOMPATIBLE_CONTRACT');
  assert.deepEqual(state.targets, acceptedTargets);
  state.setScenario('NORMAL_OPERATION');
  assert.equal(state.lastRejection, null);
});

test('consumer rejects unauthorized AIS and invalid weather without changing the displayed state', () => {
  const state = new Mc33State();
  const beforeTargets = structuredClone(state.targets);
  const beforeForecast = structuredClone(state.forecast);
  const base = {
    version: 1,
    vessel: state.vessel,
    device: 'DEMO-DEVICE',
    session: 'DEMO-LOCAL',
    timestamp: state.clock,
  };
  const ais = {
    ...base,
    contract: 'mc33-demo-ais',
    source: 'EVIL',
    capability: 'ais',
    eventId: 'AIS-2',
    data: {
      targetId: 'SIM-102',
      latitude: 42,
      longitude: -8,
      course: 90,
      speed: 5,
      speedUnit: 'kn',
    },
  };
  assert.equal(state.acceptAis(ais), false);
  assert.deepEqual(state.targets, beforeTargets);
  assert.equal(state.acceptAis({ ...ais, source: 'SIM-AIS' }), true);
  assert.equal(state.targets.find((target) => target.id === 'SIM-102').status, 'current');
  const weather = {
    ...base,
    contract: 'mc33-demo-weather',
    source: 'SIM-WEATHER',
    capability: 'weather',
    eventId: 'WEATHER-2',
    data: {
      area: 'demo',
      issuedAt: state.clock,
      validUntil: '2026-01-02T00:00:00.000Z',
      periods: [{ validAt: state.clock, windSpeed: 12, windDirection: 90, unit: 'mph' }],
    },
  };
  assert.equal(state.acceptForecast(weather), false);
  assert.deepEqual(state.forecast, beforeForecast);
  assert.equal(
    state.acceptForecast({
      ...weather,
      data: { ...weather.data, periods: [{ ...weather.data.periods[0], unit: 'kn' }] },
    }),
    true,
  );
  assert.equal(state.forecast.periods[0].unit, 'kn');
});
