import assert from 'node:assert/strict';
import test from 'node:test';
import { admitAis, admitForecast } from '../preview/landing/mc33-validation.ts';

const context = {
  vessel: 'v1',
  device: 'd1',
  session: 's1',
  source: 'demo',
  capabilities: ['ais', 'weather'],
  now: Date.parse('2026-01-01T12:01:00.000Z'),
};
const envelope = (contract, capability, data) => ({
  contract,
  version: 1,
  vessel: 'v1',
  device: 'd1',
  session: 's1',
  source: 'demo',
  capability,
  eventId: 'e1',
  timestamp: '2026-01-01T12:00:00.000Z',
  data,
});
const ais = () =>
  envelope('mc33-demo-ais', 'ais', {
    targetId: 't1',
    latitude: 42,
    longitude: -8,
    course: 90,
    speed: 5,
    speedUnit: 'kn',
  });
const weather = () =>
  envelope('mc33-demo-weather', 'weather', {
    area: 'demo',
    issuedAt: '2026-01-01T11:00:00.000Z',
    validUntil: '2026-01-01T18:00:00.000Z',
    periods: [
      { validAt: '2026-01-01T15:00:00.000Z', windSpeed: 8, windDirection: 270, unit: 'kn' },
    ],
  });
const empty = () => ({ events: {}, latest: {} });

function mutationCases(label, consumer, fixture, cases) {
  for (const [name, mutate, reason] of cases) {
    test(`${label}: ${name} rejects without corruption and recovers`, () => {
      const initial = fixture();
      const accepted = consumer(initial, context, empty());
      assert.equal(accepted.accepted, true);
      const before = structuredClone(accepted.state);
      const defect = structuredClone(initial);
      mutate(defect);
      const rejected = consumer(defect, context, accepted.state);
      assert.equal(rejected.accepted, false);
      assert.equal(rejected.reason, reason);
      assert.equal(rejected.state, accepted.state);
      assert.deepEqual(accepted.state, before);
      const restored = fixture();
      restored.eventId = 'e2';
      restored.timestamp = '2026-01-01T12:00:01.000Z';
      const recovery = consumer(restored, context, rejected.state);
      assert.equal(recovery.accepted, true);
      assert.notEqual(recovery.state, accepted.state);
    });
  }
}

const common = [
  [
    'unsupported version',
    (v) => {
      v.version = 2;
    },
    'INCOMPATIBLE_CONTRACT',
  ],
  [
    'wrong vessel',
    (v) => {
      v.vessel = 'v2';
    },
    'UNAUTHORIZED',
  ],
  [
    'wrong device',
    (v) => {
      v.device = 'd2';
    },
    'UNAUTHORIZED',
  ],
  [
    'wrong session',
    (v) => {
      v.session = 's2';
    },
    'UNAUTHORIZED',
  ],
  [
    'missing source',
    (v) => {
      v.source = '';
    },
    'UNAUTHORIZED',
  ],
  [
    'wrong capability',
    (v) => {
      v.capability = 'other';
    },
    'UNAUTHORIZED',
  ],
  [
    'future timestamp',
    (v) => {
      v.timestamp = '2026-01-01T12:02:00.000Z';
    },
    'INVALID_TIME',
  ],
  ['duplicate', () => {}, 'DUPLICATE'],
  [
    'conflicting duplicate',
    (v) => {
      v.timestamp = '2026-01-01T12:00:01.000Z';
    },
    'CONFLICTING_DUPLICATE',
  ],
  [
    'out of order',
    (v) => {
      v.eventId = 'e0';
      v.timestamp = '2026-01-01T11:59:59.000Z';
    },
    'OUT_OF_ORDER',
  ],
  [
    'unsupported field',
    (v) => {
      v.data.extra = true;
    },
    'INVALID_DATA',
  ],
];

mutationCases('AIS', admitAis, ais, [
  ...common,
  [
    'invalid coordinates',
    (v) => {
      v.data.latitude = 91;
    },
    'INVALID_DATA',
  ],
  [
    'missing target',
    (v) => {
      v.data.targetId = '';
    },
    'INVALID_DATA',
  ],
  [
    'unsupported units',
    (v) => {
      v.data.speedUnit = 'mph';
    },
    'INVALID_DATA',
  ],
  [
    'stale observation',
    (v) => {
      v.timestamp = '2026-01-01T11:58:00.000Z';
    },
    'STALE',
  ],
]);

mutationCases('WEATHER', admitForecast, weather, [
  ...common,
  [
    'expired forecast',
    (v) => {
      v.data.validUntil = '2026-01-01T12:00:00.000Z';
    },
    'EXPIRED',
  ],
  [
    'future issue',
    (v) => {
      v.data.issuedAt = '2026-01-01T13:00:00.000Z';
    },
    'INVALID_TIME',
  ],
  [
    'invalid date',
    (v) => {
      v.data.issuedAt = '2026-02-30T11:00:00.000Z';
    },
    'INVALID_TIME',
  ],
  [
    'empty forecast',
    (v) => {
      v.data.periods = [];
    },
    'INVALID_DATA',
  ],
  [
    'missing unit',
    (v) => {
      delete v.data.periods[0].unit;
    },
    'INVALID_DATA',
  ],
  [
    'unsupported unit',
    (v) => {
      v.data.periods[0].unit = 'mph';
    },
    'INVALID_DATA',
  ],
  [
    'invalid wind',
    (v) => {
      v.data.periods[0].windSpeed = -1;
    },
    'INVALID_DATA',
  ],
]);

test('capability grants are required, and null course/speed are accepted as unavailable', () => {
  const v = ais();
  v.data.course = null;
  v.data.speed = null;
  assert.equal(admitAis(v, { ...context, capabilities: [] }, empty()).reason, 'UNAUTHORIZED');
  assert.equal(admitAis(v, context, empty()).accepted, true);
});
