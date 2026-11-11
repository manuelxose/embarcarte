import { createTestIngestion } from './mc32-test-ingestion.mjs';
import { fixtureObservationContract } from './mc32-observation-fixture.mjs';
import { fixtureIdentityKeys, issueFixtureCredential } from './mc32-identity-fixture.mjs';

const sample = {
  version: '1.0',
  id: 'parallel',
  deviceId: 'd1',
  sourceId: 's1',
  kind: 'heading',
  value: 1,
  unit: 'rad',
  observedAt: '2026-01-01T00:00:00.000Z',
};
const now = Date.parse('2026-01-01T00:00:01.000Z');
const service = createTestIngestion(
  process.argv[2],
  [{ principal: 'p1', deviceId: 'd1', sourceId: 's1', kind: 'heading', capability: 'observe' }],
  () => now,
  fixtureObservationContract,
  fixtureIdentityKeys,
);
const token = issueFixtureCredential(service, 'p1', now + 10000);
const { session } = service.negotiate(
  token,
  { version: '1.0', capabilities: ['heading'] },
  {
    deviceId: 'd1',
    sourceId: 's1',
    versions: ['1.0'],
    capabilities: ['heading'],
  },
);
console.log(service.admit(token, sample, session));
service.close();
