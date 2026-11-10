import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { validateRelationships } from './mc30-relationships.mjs';
import { catalogClaimProblems } from './mc20-catalog-guards.mjs';
import {
  validateMC31Content,
  validateMC31Evidence,
  validateMC31Metadata,
  validateMC31Relationships,
} from './mc31-semantics.mjs';

export function assertConceptClaims(markup) {
  assert.fail('unapproved claim: unscoped content requires an asset-specific semantic contract');
}

export async function validate(manifest, read = readFile) {
  const mc31Relationships = JSON.parse(
    await read('docs/marea/assets/manifest/MC-31-RELATIONSHIPS.json', 'utf8'),
  );
  for (const [assetId, rows] of Object.entries(mc31Relationships))
    validateMC31Relationships(assetId, rows);
  for (const rows of Object.values(mc31Relationships))
    for (const row of rows) validateMC31Evidence(row.evidence, await read(row.evidence));
  for (const assetId of ['MR31-REFIT-001', 'MR31-WORKFLOW-001', 'MR31-CAMPAIGN-001'])
    assert(Object.hasOwn(mc31Relationships, assetId), `${assetId}: missing relationships`);
  const preview = await read('preview/landing/asset-preview.ts', 'utf8');
  for (const [id, articleId] of [
    ['MR31-REFIT-001', 'refit'],
    ['MR31-WORKFLOW-001', 'workflow'],
    ['MR31-CAMPAIGN-001', 'campaign'],
  ]) {
    const asset = manifest.assets.find((item) => item.id === id);
    assert(asset, `${id}: missing asset`);
    validateMC31Metadata(asset);
    const article = preview.match(
      new RegExp(`<article id="mc31-${articleId}"[\\s\\S]*?</article>`),
    )?.[0];
    assert(article, `${id}: missing HTML content`);
    validateMC31Content(id, article, await read(asset.path, 'utf8'));
  }
  await validateRelationships(
    JSON.parse(await read('docs/marea/assets/manifest/MC-30-RELATIONSHIPS.json', 'utf8')),
    read,
  );
  assert.equal(manifest.publication_status, 'NOT_AUTHORIZED');
  assert.equal(manifest.trademark_legal_clearance, 'NOT_GRANTED');
  assert.equal(
    manifest.review_status_scope,
    'PENDING means broader asset-release and human marine-engineering review; internal review is recorded separately.',
  );
  assert.equal(manifest.review_evidence, 'docs/marea/assets/MC30-REVIEW-RECORD.md');
  await readFile(manifest.review_evidence);
  const mc31Copy = preview.match(/<section aria-labelledby="mc31-heading"[\s\S]*?<\/section>/)?.[0];
  assert(mc31Copy, 'MC-31 preview missing');
  const catalog = JSON.parse(
    await readFile('docs/marea/catalog/data/catalog-projection.json', 'utf8'),
  );
  const ids = new Set();
  const slugs = new Set();
  for (const asset of manifest.assets) {
    assert(!ids.has(asset.id), `Duplicate id: ${asset.id}`);
    ids.add(asset.id);
    assert(/^[a-z0-9-]+$/.test(asset.slug) && !slugs.has(asset.slug), `${asset.id}: slug`);
    slugs.add(asset.slug);
    assert(
      ['BRAND', 'CONCEPT', 'DIAGRAM'].includes(asset.classification),
      `${asset.id}: classification`,
    );
    assert.equal(asset.status, 'REVIEW_PENDING');
    if (asset.id.startsWith('MR30-')) {
      assert.equal(asset.id, `MR30-${asset.category}-001`, `${asset.id}: product identity`);
      assert(
        catalog.families.some((family) => family.familyId === asset.category),
        `${asset.id}: product identity`,
      );
      assert.equal(asset.classification, 'DIAGRAM', `${asset.id}: classification`);
      assert.equal(
        asset.technical_source,
        'docs/marea/catalog/data/catalog-projection.json',
        `${asset.id}: technical source`,
      );
      assert.equal(
        asset.decision_evidence,
        'docs/marea/assets/MC30-REVIEW-RECORD.md; broader asset release pending',
        `${asset.id}: decision evidence`,
      );
      assert(asset.concept_disclosure, `${asset.id}: concept disclosure`);
      assert.equal(asset.technical_review, 'PENDING', `${asset.id}: technical review`);
      assert.equal(asset.visual_review, 'PENDING', `${asset.id}: visual review`);
    }
    assert(
      asset.alt_es &&
        asset.alt_en &&
        asset.provenance &&
        asset.license &&
        asset.target &&
        asset.author &&
        asset.optimization &&
        asset.decision_evidence,
    );
    assert.equal(asset.reviewer, null);
    assert.equal(asset.format, 'svg');
    if (asset.id.startsWith('MR31-')) {
      assert(asset.technical_source && asset.concept_disclosure, `${asset.id}: concept evidence`);
      const expected = {
        'MR31-REFIT-001': ['installation', 'DIAGRAM'],
        'MR31-WORKFLOW-001': ['professional', 'DIAGRAM'],
        'MR31-CAMPAIGN-001': ['campaign', 'CONCEPT'],
      }[asset.id];
      assert(
        expected && asset.category === expected[0] && asset.classification === expected[1],
        `${asset.id}: identity or classification`,
      );
      const claims = `${asset.alt_es} ${asset.alt_en} ${asset.target}`;
      assert(
        !/available for sale|certified installation|instalación certificada|disponible para comprar|\b\d+\s?(?:€|eur\b)/i.test(
          claims,
        ) && catalogClaimProblems(claims).length === 0,
        `${asset.id}: unapproved commercial claim`,
      );
      await readFile(asset.technical_source);
    }
    const previewValues = asset.id.startsWith('MR31-')
      ? [`${asset.slug}.svg`, asset.alt_es, asset.alt_en]
      : [asset.id, `${asset.slug}.svg`, asset.alt_es, asset.alt_en, String(asset.bytes)];
    for (const value of previewValues) {
      assert(preview.replace(/\s+/g, ' ').includes(value), `${asset.id}: preview metadata differs`);
    }
    assert(
      /^(preview\/landing\/assets|docs\/marea\/brand\/assets\/logo)\/[a-z0-9-]+\.svg$/.test(
        asset.path,
      ),
      `${asset.id}: path`,
    );
    const data = await readFile(asset.path);
    assert.equal(data.length, asset.bytes, `${asset.id}: bytes`);
    assert.equal(
      createHash('sha256').update(data).digest('hex'),
      asset.sha256,
      `${asset.id}: hash`,
    );
    const svg = data.toString('utf8');
    const root = svg.match(/<svg\b[^>]*>/)?.[0] ?? '';
    assert(
      root.includes(`width="${asset.width}"`) && root.includes(`height="${asset.height}"`),
      `${asset.id}: dimensions`,
    );
    assert(root.includes(`viewBox="0 0 ${asset.width} ${asset.height}"`), `${asset.id}: viewBox`);
    assert(
      !/<script\b|<foreignObject\b|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|\/\/|data:)/i.test(
        svg,
      ),
      `${asset.id}: unsafe SVG`,
    );
    assert(!/(?:href|src)\s*=\s*["'](?!#)[^"']+/i.test(svg), `${asset.id}: external reference`);
  }
  assert.equal(ids.size, 15);
  for (const id of ['MR31-REFIT-001', 'MR31-WORKFLOW-001', 'MR31-CAMPAIGN-001'])
    assert(ids.has(id), `Missing ${id}`);
}
const manifest = JSON.parse(await readFile('docs/marea/assets/manifest/MC-29-ASSETS.json', 'utf8'));
await validate(manifest);
console.log(
  `MC-29: ${manifest.assets.length} SVG files verified; manifest release status: ${manifest.publication_status}.`,
);
