import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateRelationships } from './mc30-relationships.mjs';

const rows = JSON.parse(await readFile('docs/marea/assets/manifest/MC-30-RELATIONSHIPS.json', 'utf8'));
test('accepts the reviewed relationship inventory', async () => validateRelationships(rows));
for (const [name, index, field, value, reason] of [
  ['AIS transmission', 0, 'type', 'transmit', /unsupported relationship/],
  ['tested NMEA compatibility', 3, 'limitation', 'NMEA compatibility is tested.', /unsupported limitation/],
  ['autonomous PILOT', 9, 'limitation', 'Autonomous steering is available.', /unsupported limitation/],
  ['verified emergency stop', 9, 'limitation', 'Emergency stop and motor isolation are verified.', /unsupported limitation/],
  ['FLEET vessel control', 10, 'type', 'control vessel', /unsupported relationship/],
  ['invented hardware specification', 8, 'limitation', 'Display is 12 inches.', /unsupported limitation/],
  ['unsupported certification', 8, 'limitation', 'The device is certified.', /unsupported limitation/],
  ['invalid destination', 3, 'destination', 'PILOT helm', /unsupported relationship/],
  ['missing evidence', 0, 'evidence', '', /missing relationship evidence/],
  ['incorrect status', 0, 'status', 'VERIFIED', /unsupported relationship/],
  ['commercial availability', 9, 'limitation', 'Available for sale.', /unsupported limitation/],
]) {
  test(`rejects ${name}`, async () => {
    const copy = structuredClone(rows);
    copy[index][field] = value;
    await assert.rejects(validateRelationships(copy), reason);
  });
}
test('rejects a missing relationship', async () => {
  await assert.rejects(validateRelationships(rows.slice(1)), /missing relationship/);
});
for (const [path, injected] of [
  ['preview/landing/assets/ais-receive-concept.svg', '<text>AIS transmits</text>'],
  ['preview/landing/assets/ecosystem-concept.svg', '<text>Verified integrations</text>'],
  ['preview/landing/asset-preview.ts', 'PILOT autonomous steering is available'],
]) {
  test(`requires re-review after changing ${path}`, async () => {
    const changed = async (name) => {
      const contents = await readFile(name);
      return name === path ? Buffer.concat([contents, Buffer.from(injected)]) : contents;
    };
    await assert.rejects(validateRelationships(rows, changed), /semantic review required/);
  });
}
