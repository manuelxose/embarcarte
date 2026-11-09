import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { validateRelationships } from './mc30-relationships.mjs';

export async function validate(manifest) {
await validateRelationships(JSON.parse(await readFile('docs/marea/assets/manifest/MC-30-RELATIONSHIPS.json', 'utf8')));
assert.equal(manifest.publication_status, 'USER_AUTHORIZED_RELEASE_PENDING');
assert.equal(manifest.trademark_legal_clearance, 'USER_ATTESTED');
assert.equal(manifest.review_status_scope, 'PENDING means broader asset-release and human marine-engineering review; internal review is recorded separately.');
assert.equal(manifest.review_evidence, 'docs/marea/assets/MC30-REVIEW-RECORD.md');
await readFile(manifest.review_evidence);
const preview = await readFile('preview/landing/asset-preview.ts', 'utf8');
const catalog = JSON.parse(await readFile('docs/marea/catalog/data/catalog-projection.json', 'utf8'));
const ids = new Set();
const slugs = new Set();
for (const asset of manifest.assets) {
  assert(!ids.has(asset.id), `Duplicate id: ${asset.id}`);
  ids.add(asset.id);
  assert(/^[a-z0-9-]+$/.test(asset.slug) && !slugs.has(asset.slug), `${asset.id}: slug`);
  slugs.add(asset.slug);
  assert(['BRAND', 'CONCEPT', 'DIAGRAM'].includes(asset.classification), `${asset.id}: classification`);
  assert.equal(asset.status, 'REVIEW_PENDING');
  if (asset.id.startsWith('MR30-')) {
    assert.equal(asset.id, `MR30-${asset.category}-001`, `${asset.id}: product identity`);
    assert(catalog.families.some(family => family.familyId === asset.category), `${asset.id}: product identity`);
    assert.equal(asset.classification, 'DIAGRAM', `${asset.id}: classification`);
    assert.equal(asset.technical_source, 'docs/marea/catalog/data/catalog-projection.json', `${asset.id}: technical source`);
    assert.equal(asset.decision_evidence, 'docs/marea/assets/MC30-REVIEW-RECORD.md; broader asset release pending', `${asset.id}: decision evidence`);
    assert(asset.concept_disclosure, `${asset.id}: concept disclosure`);
    assert.equal(asset.technical_review, 'PENDING', `${asset.id}: technical review`);
    assert.equal(asset.visual_review, 'PENDING', `${asset.id}: visual review`);
  }
  assert(asset.alt_es && asset.alt_en && asset.provenance && asset.license && asset.target && asset.author && asset.optimization && asset.decision_evidence);
  assert.equal(asset.reviewer, null);
  assert.equal(asset.format, 'svg');
  for (const value of [asset.id, `${asset.slug}.svg`, asset.alt_es, asset.alt_en, String(asset.bytes)]) {
    assert(preview.includes(value), `${asset.id}: preview metadata differs`);
  }
  assert(/^(preview\/landing\/assets|docs\/marea\/brand\/assets\/logo)\/[a-z0-9-]+\.svg$/.test(asset.path), `${asset.id}: path`);
  const data = await readFile(asset.path);
  assert.equal(data.length, asset.bytes, `${asset.id}: bytes`);
  assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256, `${asset.id}: hash`);
  const svg = data.toString('utf8');
  const root = svg.match(/<svg\b[^>]*>/)?.[0] ?? '';
  assert(root.includes(`width="${asset.width}"`) && root.includes(`height="${asset.height}"`), `${asset.id}: dimensions`);
  assert(root.includes(`viewBox="0 0 ${asset.width} ${asset.height}"`), `${asset.id}: viewBox`);
  assert(!/<script\b|<foreignObject\b|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|\/\/|data:)/i.test(svg), `${asset.id}: unsafe SVG`);
  assert(!/(?:href|src)\s*=\s*["'](?!#)[^"']+/i.test(svg), `${asset.id}: external reference`);
}
assert.equal(ids.size, 12);
}
const manifest = JSON.parse(await readFile('docs/marea/assets/manifest/MC-29-ASSETS.json', 'utf8'));
await validate(manifest);
console.log(`MC-29: ${manifest.assets.length} SVG files verified; manifest release status: ${manifest.publication_status}.`);
