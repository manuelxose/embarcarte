import { createTestIngestion } from './mc32-test-ingestion.mjs';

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
);
console.log(service.admit(service.issue('p1', now + 10000), sample));
service.close();
