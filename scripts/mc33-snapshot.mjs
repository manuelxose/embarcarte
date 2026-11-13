// Server-only synthetic snapshot; MC-32 validates motion, MC-33 validates the other families.
import { createMc33Session } from './mc33-session.mjs';
import { createMc33MotionIngestion, mc33MotionSample } from './mc33-motion-ingestion.mjs';
import { admitAis, admitForecast } from '../preview/landing/mc33-validation.ts';
import { requireDemoVessel } from './mc35-fleet-vessel-id.mjs';

export function createMc33Snapshot(contract, now, vessel = 'DEMO-VESSEL-01') {
  requireDemoVessel(vessel);
  const instant = now();
  const timestamp = new Date(instant - 1000).toISOString();
  const motion = createMc33MotionIngestion(contract, now, vessel);
  try {
    if (
      motion.submit(
        mc33MotionSample('heading', 'heading-1', (83 * Math.PI) / 180, timestamp, vessel),
      ) !== 'ADMITTED' ||
      motion.submit(
        mc33MotionSample('speed', 'speed-1', (5.4 * 1852) / 3600, timestamp, vessel),
      ) !== 'ADMITTED'
    )
      throw new Error('MOTION_REJECTED');
    const reading = motion.read();
    if (!reading.heading || !reading.speed || reading.error) throw new Error('MOTION_UNAVAILABLE');
    const validate = (kind, payload) => {
      const context = {
        vessel: payload.vessel,
        device: payload.device,
        session: payload.session,
        source: payload.source,
        capabilities: [kind],
        now: instant,
      };
      return (kind === 'ais' ? admitAis : admitForecast)(payload, context, {
        events: {},
        latest: {},
      }).accepted;
    };
    const service = createMc33Session({
      now,
      vessel,
      validators: {
        position: (data) =>
          data &&
          Object.keys(data).sort().join(',') === 'lat,lon' &&
          Number.isFinite(data.lat) &&
          Math.abs(data.lat) <= 90 &&
          Number.isFinite(data.lon) &&
          Math.abs(data.lon) <= 180,
        ais: (_data, payload) => validate('ais', payload),
        weather: (_data, payload) => validate('weather', payload),
        motion: (data) => data === reading,
      },
    });
    const periods = [0, 3, 6, 9].map((hours) => ({
      validAt: new Date(instant + hours * 3600000).toISOString(),
      windSpeed: 8 + hours,
      windDirection: 270,
      unit: 'kn',
    }));
    const fixtures = {
      position: { lat: 42.24, lon: -8.72 },
      ais: {
        targetId: 'SIM-101',
        latitude: 42.25,
        longitude: -8.7,
        course: 210,
        speed: 4.2,
        speedUnit: 'kn',
      },
      weather: {
        area: 'Demo area / Zona demo',
        issuedAt: timestamp,
        validUntil: new Date(instant + 12 * 3600000).toISOString(),
        periods,
      },
      motion: reading,
    };
    const result = {};
    for (const [kind, data] of Object.entries(fixtures)) {
      const accepted = service.admit(service.emit(kind, data, `${kind}-1`, timestamp));
      if (!accepted.accepted) throw new Error(`SNAPSHOT_REJECTED:${kind}:${accepted.error}`);
      result[kind] = accepted.accepted;
    }
    return result;
  } finally {
    motion.close();
  }
}
