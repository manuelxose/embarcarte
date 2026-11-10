import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// These tuples encode the independently reviewed conceptual relationships, not verified integrations.
const allowed = new Set([
  'MR30-AIS-001|external AIS broadcasts|AIS receiver|receive|DEFINED_NOT_TESTED|src/app/marea-catalog/content/ais.ts',
  'MR30-AIS-001|AIS receiver|target list|present|DEFINED_NOT_TESTED|src/app/marea-catalog/content/ais.ts',
  'MR30-NAV-001|NAV concept|navigation panels|illustrate|PROPOSED|src/app/marea-catalog/content/nav.ts',
  'MR30-HUB-001|abstract data sources|HUB gateway|collect|PROPOSED|src/app/marea-catalog/content/hub.ts',
  'MR30-HUB-001|HUB gateway|abstract consumers|provide data|PROPOSED|src/app/marea-catalog/content/hub.ts',
  'MR30-SENSE-001|sensing domains|measurement record|illustrate|PROPOSED|src/app/marea-catalog/content/sense.ts',
  'MR30-WATCH-001|vessel condition|remote status view|monitor|PROPOSED|src/app/marea-catalog/content/watch.ts',
  'MR30-WEATHER-001|illustrative weather information|timeline|present|PROPOSED|src/app/marea-catalog/content/weather.ts',
  'MR30-DISPLAY-001|illustrative navigation view|DISPLAY concept|present|PROPOSED|docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md',
  'MR30-PILOT-001|supervised operator|conceptual steering system|supervise|PROPOSED|docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md',
  'MR30-FLEET-001|organization|vessel records|read|PROPOSED|docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md',
]);
const fields = ['asset', 'source', 'destination', 'type', 'status', 'evidence', 'limitation'];
const limitations = [
  'Receive only; AIS transmission is not supported and decoder licence remains blocked.',
  'Reception, processing and compatibility are not verified.',
  'No licensed charts or production software are depicted.',
  'Connections, protocols and compatibility are not tested.',
  'Connections, protocols and compatibility are not tested.',
  'Accuracy and calibration are unverified; independent connectivity is not implied.',
  'Connectivity and notification delivery are not verified or guaranteed.',
  'No live data or contracted provider is represented.',
  'No hardware specifications or PILOT control authority are established.',
  'Safety is blocked; no autonomous or remote helm control is available.',
  'Read-only and tenant isolation are intended, not verified; no vessel control or SLA.',
];
const permittedLimitations = new Map([...allowed].map((key, index) => [key, limitations[index]]));
// Changing a reviewed artifact requires a new semantic review and a new pin.
const reviewedFiles = new Map([
  ['preview/landing/asset-preview.ts', '5e6c2b759c685812d92210f5dcdbb6038d71ae335471e0714e576d630c217e78'],
  ['preview/landing/assets/ecosystem-concept.svg', 'ff995d877509d4d54e29a47b06b40e30dbc9f1cfad43d508d978964949a04632'],
  ['preview/landing/assets/ais-receive-concept.svg', '3a883eb9a245b963775de358a34e6025e9ceb16dfb6f0f963b666e524d4a0452'],
  ['preview/landing/assets/nav-navigation-concept.svg', '327285064868859cb83e9134edbb94c988fe37cd5beef9ba69b6b15b07d75db8'],
  ['preview/landing/assets/hub-gateway-concept.svg', 'ee05d15fe07f0b7cdab381b56e1f0a10f8c6df57c43b35e9542c7605980febaa'],
  ['preview/landing/assets/sense-measurement-concept.svg', '898254d87eb210a5116cb8d6d079e300397ec619de6691709ca39d0504819dac'],
  ['preview/landing/assets/watch-monitoring-concept.svg', '499947b6ac6dda5bb186c6db651604ca21fbc8cc73ea34737a06b729bfd23870'],
  ['preview/landing/assets/weather-concept.svg', '4604241dad3b399ff6861f17676a6967aae4fce0ef860077c44cfd4ad037d96c'],
  ['preview/landing/assets/display-concept.svg', '1aa5169ec2cbe9900c71f780338462a814d169d0c4b2153c9f625d6bcadf9150'],
  ['preview/landing/assets/pilot-supervision-concept.svg', 'b0b32950155f7ae958aeb9e2c707def400bba1b5ee939d56b77c3438ba663a4b'],
  ['preview/landing/assets/fleet-boundaries-concept.svg', 'ce05960ff1fd355816f481b6a3acb0f577e747e9ffddec8f4ef2200fcc7bb37f'],
]);

export async function validateRelationships(rows, read = readFile) {
  assert(Array.isArray(rows), 'relationships must be an array');
  const seen = new Set();
  for (const row of rows) {
    assert.deepEqual(Object.keys(row).sort(), [...fields].sort(), 'relationship fields');
    assert(fields.every((key) => typeof row[key] === 'string' && row[key].trim()), 'missing relationship evidence or limitation');
    const key = fields.slice(0, 6).map((field) => row[field]).join('|');
    assert(allowed.has(key), `unsupported relationship or status: ${key}`);
    assert.equal(row.limitation, permittedLimitations.get(key), `unsupported limitation or claim: ${key}`);
    assert(!seen.has(key), `duplicate relationship: ${key}`);
    await access(row.evidence);
    seen.add(key);
  }
  assert.equal(seen.size, allowed.size, 'missing relationship');
  for (const [path, hash] of reviewedFiles) {
    assert.equal(createHash('sha256').update(await read(path)).digest('hex'), hash, `semantic review required: ${path}`);
  }
}
