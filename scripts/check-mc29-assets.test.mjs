import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validate } from './check-mc29-assets.mjs';

const manifest = JSON.parse(await readFile('docs/marea/assets/manifest/MC-29-ASSETS.json', 'utf8'));
test('validates the actual asset inventory', async () => validate(manifest));
test('does not promote user attestation to an independently cleared release', async () => {
  const copy = structuredClone(manifest);
  copy.trademark_legal_clearance = 'GRANTED';
  await assert.rejects(validate(copy), /USER_ATTESTED/);
  copy.trademark_legal_clearance = 'USER_ATTESTED';
  copy.publication_status = 'AUTHORIZED';
  await assert.rejects(validate(copy), /USER_AUTHORIZED_RELEASE_PENDING/);
});
test('rejects an unknown MC-30 product identity for the intended reason', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find(asset => asset.id === 'MR30-AIS-001').category = 'INVALID';
  await assert.rejects(validate(copy), /product identity/);
});
test('rejects a different valid family and non-diagram classification', async () => {
  const copy = structuredClone(manifest);
  const asset = copy.assets.find(asset => asset.id === 'MR30-AIS-001');
  asset.category = 'NAV';
  await assert.rejects(validate(copy), /product identity/);
  asset.category = 'AIS';
  asset.classification = 'BRAND';
  await assert.rejects(validate(copy), /classification/);
});
test('rejects a conceptual diagram classified as a real product', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find(asset => asset.id === 'MR30-AIS-001').classification = 'REAL_PRODUCT';
  await assert.rejects(validate(copy), /classification/);
});
test('requires the recorded internal review for each MC-30 asset', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find(asset => asset.id === 'MR30-AIS-001').decision_evidence = 'Independent review pending';
  await assert.rejects(validate(copy), /decision evidence/);
});
for (const [name, change] of [
  ['unknown classification', a => { a.classification = 'CERTIFIED'; }],
  ['unreviewed asset marked accepted', a => { a.status = 'ACCEPTED'; }],
  ['missing alt', a => { a.alt_en = ''; }],
  ['wrong dimensions', a => { a.width = 1; }],
  ['wrong checksum', a => { a.sha256 = '0'; }],
  ['path escape', a => { a.path = '../secret.svg'; }],
  ['missing rights', a => { a.license = ''; }],
  ['missing file', a => { a.path = 'preview/landing/assets/missing.svg'; }],
  ['duplicate id', (a, assets) => { a.id = assets[1].id; }],
  ['duplicate slug', (a, assets) => { a.slug = assets[1].slug; }],
  ['missing authorship', a => { a.author = ''; }],
]) {
  test(`rejects ${name}`, async () => {
    const copy = structuredClone(manifest);
    change(copy.assets[0], copy.assets);
    await assert.rejects(validate(copy));
  });
}
