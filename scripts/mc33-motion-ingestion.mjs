// Test-only synthetic identity and in-memory ingestion; never a production credential or hardware path.
import { createTestIngestion } from './mc32-test-ingestion.mjs';
import { fixtureIdentityKeys, issueFixtureCredential } from './mc32-identity-fixture.mjs';
import { requireDemoVessel } from './mc35-fleet-vessel-id.mjs';

const sourceId = 'mc33-synthetic-motion';
const principal = 'sim';
const capabilities = ['heading', 'speed'];

/** The caller supplies the verified MC-32 shared contract and a deterministic clock. */
export function createMc33MotionIngestion(contract, now, deviceId = 'DEMO-VESSEL-01') {
  requireDemoVessel(deviceId);
  const grants = capabilities.map((kind) => ({
    principal,
    deviceId,
    sourceId,
    kind,
    capability: 'observe',
  }));
  const service = createTestIngestion(':memory:', grants, now, contract, fixtureIdentityKeys);
  const token = issueFixtureCredential(service, principal, now() + 60_000);
  const { session, error } = service.negotiate(
    token,
    { version: '1.0', capabilities },
    { deviceId, sourceId, versions: ['1.0'], capabilities },
  );
  if (!session) {
    service.close();
    throw new Error(error ?? 'SESSION_UNAVAILABLE');
  }
  return {
    submit(sample) {
      return service.admit(token, sample, session);
    },
    read() {
      const headingResult = service.readHeading(token, session);
      const speedResult = service.readSpeed(token, session);
      if (headingResult.error || speedResult.error)
        return { error: headingResult.error ?? speedResult.error };
      const current = (value) => value && now() - Date.parse(value.observedAt) <= 60_000;
      const heading = current(headingResult.heading) ? headingResult.heading : null;
      const speed = current(speedResult.speed) ? speedResult.speed : null;
      return {
        heading: heading
          ? { value: heading.degrees, unit: 'deg', observedAt: heading.observedAt }
          : null,
        speed: speed
          ? {
              value: (speed.metersPerSecond * 3600) / 1852,
              unit: 'kn',
              observedAt: speed.observedAt,
            }
          : null,
        provenance: { version: '1.0', deviceId, sourceId, capabilities: [...capabilities] },
      };
    },
    close() {
      service.close();
    },
  };
}

export function mc33MotionSample(kind, id, value, observedAt, deviceId = 'DEMO-VESSEL-01') {
  requireDemoVessel(deviceId);
  if (!capabilities.includes(kind)) throw new TypeError('UNSUPPORTED_CAPABILITY');
  return {
    version: '1.0',
    id,
    deviceId,
    sourceId,
    kind,
    value,
    unit: kind === 'heading' ? 'rad' : 'm/s',
    observedAt,
  };
}
