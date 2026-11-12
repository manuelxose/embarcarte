import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMc33Snapshot } from './mc33-snapshot.mjs';
import { Mc33State } from '../preview/landing/mc33-state.ts';

test('one server session feeds the three consumers atomically and recovers after tampering', async () => {
  const marine = process.env.MC32_OPEN_MARINE_PATH ?? resolve('../open-marine-mc32');
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js'))
  );
  const make = () => createMc33Snapshot(contract, () => Date.parse('2026-01-01T12:00:00.000Z'));
  const state = new Mc33State();
  const first = make();
  assert.equal(state.acceptSnapshot(first), true);
  assert.equal(state.acceptSnapshot(first), false);
  const previous = structuredClone({
    position: state.position,
    targets: state.targets,
    forecast: state.forecast,
  });
  for (const mutate of [
    (snapshot) => {
      snapshot.ais.session = 'other';
    },
    (snapshot) => {
      snapshot.weather.vessel = 'another-vessel';
    },
    (snapshot) => {
      snapshot.position.device = 'another-device';
    },
    (snapshot) => {
      snapshot.ais.source = '';
    },
    (snapshot) => {
      snapshot.ais.data.targetId = '';
    },
    (snapshot) => {
      snapshot.ais.data.speedUnit = 'mph';
    },
    (snapshot) => {
      snapshot.ais.timestamp = '2025-12-31T00:00:00.000Z';
    },
    (snapshot) => {
      snapshot.ais.version = 2;
    },
    (snapshot) => {
      snapshot.position.data.lat = 91;
    },
    (snapshot) => {
      delete snapshot.position.data.lon;
    },
    (snapshot) => {
      snapshot.position.timestamp = '2025-12-31T00:00:00.000Z';
    },
    (snapshot) => {
      snapshot.ais.data.latitude = 100;
    },
    (snapshot) => {
      snapshot.weather.data.periods[0].unit = 'mph';
    },
    (snapshot) => {
      snapshot.weather.source = '';
    },
    (snapshot) => {
      snapshot.weather.source = 'SIM-WEATHER-OTHER';
    },
    (snapshot) => {
      delete snapshot.weather.data.periods[0].unit;
    },
    (snapshot) => {
      snapshot.weather.data.periods[0].windSpeed = -1;
    },
    (snapshot) => {
      snapshot.weather.data.periods = [];
    },
    (snapshot) => {
      snapshot.weather.data.validUntil = '2026-01-01T11:59:59.000Z';
    },
    (snapshot) => {
      snapshot.weather.data.issuedAt = '2026-01-01T12:00:01.000Z';
    },
    (snapshot) => {
      snapshot.motion.data.heading.observedAt = '2025-12-31T00:00:00.000Z';
    },
  ]) {
    const bad = make();
    mutate(bad);
    assert.equal(state.acceptSnapshot(bad), false);
    assert.deepEqual(
      { position: state.position, targets: state.targets, forecast: state.forecast },
      previous,
    );
    assert.equal(state.acceptSnapshot(make()), true);
  }
  assert.equal(state.acceptSnapshot(make()), true);
  assert.equal(state.positionStatus, 'CURRENT');
  assert.equal(state.targets[0].status, 'current');
  assert.equal(state.weatherStatus, 'current');
});
