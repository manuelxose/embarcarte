import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertConceptClaims, validate } from './check-mc29-assets.mjs';

const manifest = JSON.parse(await readFile('docs/marea/assets/manifest/MC-29-ASSETS.json', 'utf8'));
test('rejects an incorrect MC-31 classification and missing concept evidence', async () => {
  const copy = structuredClone(manifest);
  const asset = copy.assets.find((item) => item.id === 'MR31-REFIT-001');
  asset.classification = 'BRAND';
  await assert.rejects(validate(copy), /classification/);
  asset.classification = 'DIAGRAM';
  asset.concept_disclosure = '';
  await assert.rejects(validate(copy), /concept evidence/);
});
test('rejects an unapproved commercial claim in MC-31 metadata', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find((item) => item.id === 'MR31-REFIT-001').alt_en = 'Available for sale';
  await assert.rejects(validate(copy), /unapproved commercial claim/);
});
test('rejects unsupported claims in HTML and SVG text', () => {
  for (const markup of [
    '<p>certified autopilot</p>',
    '<svg><text>certified autopilot</text></svg>',
  ]) {
    assert.throws(() => assertConceptClaims(markup), /unapproved claim/);
  }
});
test('rejects an unapproved euro price in MC-31 metadata', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find((item) => item.id === 'MR31-REFIT-001').alt_en = '199 €';
  await assert.rejects(validate(copy), /unapproved commercial claim/);
});
test('validates the actual asset inventory', async () => validate(manifest));
test('does not promote user attestation to an independently cleared release', async () => {
  const copy = structuredClone(manifest);
  copy.trademark_legal_clearance = 'GRANTED';
  await assert.rejects(validate(copy), /NOT_GRANTED/);
  copy.trademark_legal_clearance = 'NOT_GRANTED';
  copy.publication_status = 'AUTHORIZED';
  await assert.rejects(validate(copy), /NOT_AUTHORIZED/);
});
test('rejects an unknown MC-30 product identity for the intended reason', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find((asset) => asset.id === 'MR30-AIS-001').category = 'INVALID';
  await assert.rejects(validate(copy), /product identity/);
});
test('rejects a different valid family and non-diagram classification', async () => {
  const copy = structuredClone(manifest);
  const asset = copy.assets.find((asset) => asset.id === 'MR30-AIS-001');
  asset.category = 'NAV';
  await assert.rejects(validate(copy), /product identity/);
  asset.category = 'AIS';
  asset.classification = 'BRAND';
  await assert.rejects(validate(copy), /classification/);
});
test('rejects a conceptual diagram classified as a real product', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find((asset) => asset.id === 'MR30-AIS-001').classification = 'REAL_PRODUCT';
  await assert.rejects(validate(copy), /classification/);
});
test('requires the recorded internal review for each MC-30 asset', async () => {
  const copy = structuredClone(manifest);
  copy.assets.find((asset) => asset.id === 'MR30-AIS-001').decision_evidence =
    'Independent review pending';
  await assert.rejects(validate(copy), /decision evidence/);
});
for (const [name, change] of [
  [
    'unknown classification',
    (a) => {
      a.classification = 'CERTIFIED';
    },
  ],
  [
    'unreviewed asset marked accepted',
    (a) => {
      a.status = 'ACCEPTED';
    },
  ],
  [
    'missing alt',
    (a) => {
      a.alt_en = '';
    },
  ],
  [
    'wrong dimensions',
    (a) => {
      a.width = 1;
    },
  ],
  [
    'wrong checksum',
    (a) => {
      a.sha256 = '0';
    },
  ],
  [
    'path escape',
    (a) => {
      a.path = '../secret.svg';
    },
  ],
  [
    'missing rights',
    (a) => {
      a.license = '';
    },
  ],
  [
    'missing file',
    (a) => {
      a.path = 'preview/landing/assets/missing.svg';
    },
  ],
  [
    'duplicate id',
    (a, assets) => {
      a.id = assets[1].id;
    },
  ],
  [
    'duplicate slug',
    (a, assets) => {
      a.slug = assets[1].slug;
    },
  ],
  [
    'missing authorship',
    (a) => {
      a.author = '';
    },
  ],
]) {
  test(`rejects ${name}`, async () => {
    const copy = structuredClone(manifest);
    change(copy.assets[0], copy.assets);
    await assert.rejects(validate(copy));
  });
}
