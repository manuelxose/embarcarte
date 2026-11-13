// Synthetic server-side admission; this is not a production credential or hardware interface.
import { createMc33MotionIngestion, mc33MotionSample } from './mc33-motion-ingestion.mjs';

export function admitMc34Speed(contract, value, now, vessel = 'DEMO-VESSEL-01') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return { error: 'INVALID_VALUE' };
  const time = now();
  if (!Number.isSafeInteger(time) || !Number.isFinite(new Date(time).getTime()))
    return { error: 'INVALID_CLOCK' };
  const service = createMc33MotionIngestion(contract, () => time, vessel);
  try {
    const observedAt = new Date(time).toISOString();
    const result = service.submit(
      mc33MotionSample('speed', 'mc34-speed-1', value, observedAt, vessel),
    );
    if (result !== 'ADMITTED') return { error: result };
    const data = service.read();
    if (data.error || !data.speed) return { error: data.error ?? 'MOTION_UNAVAILABLE' };
    return {
      value: (data.speed.value * 1852) / 3600,
      unit: 'm/s',
      observedAt,
      provenance: { ...data.provenance, boundary: 'MC32_SYNTHETIC_SERVER', session: 'ephemeral' },
    };
  } finally {
    service.close();
  }
}
