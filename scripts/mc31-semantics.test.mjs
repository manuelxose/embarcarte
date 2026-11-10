import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertConceptClaims, validate } from './check-mc29-assets.mjs';
import { validateMC31Relationships } from './mc31-semantics.mjs';

const manifest = JSON.parse(await readFile('docs/marea/assets/manifest/MC-29-ASSETS.json', 'utf8'));
const path = 'docs/marea/assets/manifest/MC-31-RELATIONSHIPS.json';
const baseline = JSON.parse(await readFile(path, 'utf8'));
const previewPath = 'preview/landing/asset-preview.ts';
const preview = await readFile(previewPath, 'utf8');

test('unscoped NAV to engine claim fails closed', () => {
  assert.throws(
    () => assertConceptClaims('MAREA NAV connects directly to the engine'),
    /unapproved claim/,
  );
});
test('structured NAV to engine relationship is rejected', async () => {
  await validate(manifest);
  const mutated = structuredClone(baseline);
  mutated['MR31-REFIT-001'][0].source = 'NAV';
  mutated['MR31-REFIT-001'][0].destination = 'engine';
  await assert.rejects(
    validate(manifest, (file, encoding) =>
      file === path ? JSON.stringify(mutated) : readFile(file, encoding),
    ),
    /unsupported relationship source/,
  );
  await validate(manifest);
});

test('changed canonical evidence requires review', async () => {
  await validate(manifest);
  const evidence = 'src/app/marea-catalog/content/hub.ts';
  await assert.rejects(
    validate(manifest, (file, encoding) =>
      file === evidence ? 'unrelated evidence' : readFile(file, encoding),
    ),
    /evidence changed/,
  );
  await validate(manifest);
});

test('inherited names cannot bypass asset identity checks', async () => {
  await validate(manifest);
  assert.throws(() => validateMC31Relationships('toString', []), /unknown asset/);
  const mutated = { ...baseline, toString: [] };
  await assert.rejects(
    validate(manifest, (file, encoding) =>
      file === path ? JSON.stringify(mutated) : readFile(file, encoding),
    ),
    /unknown asset/,
  );
  await validate(manifest);
});

test('manifest slugs cannot be exchanged between assets', async () => {
  await validate(manifest);
  const changed = structuredClone(manifest);
  const a = changed.assets.find((item) => item.id === 'MR31-REFIT-001');
  const b = changed.assets.find((item) => item.id === 'MR31-CAMPAIGN-001');
  [a.slug, b.slug] = [b.slug, a.slug];
  await assert.rejects(validate(changed), /slug and path disagree/);
  await validate(manifest);
});

for (const asset of manifest.assets.filter((item) => item.id.startsWith('MR31-'))) {
  const articleId = {
    'MR31-REFIT-001': 'refit',
    'MR31-WORKFLOW-001': 'workflow',
    'MR31-CAMPAIGN-001': 'campaign',
  }[asset.id];
  const limitations = {
    'MR31-REFIT-001': ['No es un plano de instalación.', 'Not an installation plan.'],
    'MR31-WORKFLOW-001': [
      'No existe una red de instaladores aprobada ni un servicio certificado.',
      'No approved installer network or certified service exists.',
    ],
    'MR31-CAMPAIGN-001': ['límites aún por verificar.', 'and limits still to be verified.'],
  }[asset.id];
  for (const [locale, limitation] of [
    ['es', limitations[0]],
    ['en', limitations[1]],
  ]) {
    test(`${asset.id}: missing ${locale} limitation`, async () => {
      await validate(manifest);
      assert(preview.includes(limitation), 'mutation target exists');
      const read = (file, encoding) =>
        file === previewPath ? preview.replace(limitation, '') : readFile(file, encoding);
      await assert.rejects(validate(manifest, read), /unreviewed HTML content/);
      await validate(manifest);
    });
  }
  for (const [name, field, value] of [
    ['unknown source', 'source', 'unknown'],
    ['unknown destination', 'destination', 'unknown'],
    ['unsupported relationship', 'type', 'connects directly'],
    ['unverified promotion', 'status', 'VERIFIED'],
    ['missing evidence', 'evidence', ''],
    ['false evidence', 'evidence', 'package.json'],
    ['missing limitation', 'limitation', ''],
  ]) {
    test(`${asset.id}: ${name}`, async () => {
      await validate(manifest);
      const mutated = structuredClone(baseline);
      mutated[asset.id][0][field] = value;
      const read = (file, encoding) =>
        file === path ? JSON.stringify(mutated) : readFile(file, encoding);
      await assert.rejects(
        validate(manifest, read),
        new RegExp(`unsupported relationship ${field}`),
      );
      await validate(manifest);
    });
  }
  test(`${asset.id}: reversed direction`, async () => {
    await validate(manifest);
    const mutated = structuredClone(baseline);
    const row = mutated[asset.id][0];
    [row.source, row.destination] = [row.destination, row.source];
    await assert.rejects(
      validate(manifest, (file, encoding) =>
        file === path ? JSON.stringify(mutated) : readFile(file, encoding),
      ),
      /unsupported relationship source/,
    );
    await validate(manifest);
  });
  for (const [name, target, change, diagnostic] of [
    [
      'unsupported SVG label',
      asset.path,
      (s) => s.replace('CONCEPT', 'CERTIFIED'),
      /unreviewed SVG content/,
    ],
    [
      'contradictory HTML',
      previewPath,
      (s) =>
        s.replace(
          new RegExp(`(<article id="mc31-${articleId}"[\\s\\S]*?)(</article>)`),
          '$1MAREA NAV connects directly to the engine$2',
        ),
      /unreviewed HTML content/,
    ],
    [
      'false certification',
      previewPath,
      (s) =>
        s.replace(
          new RegExp(`(<article id="mc31-${articleId}"[\\s\\S]*?)(</article>)`),
          '$1Certified installation$2',
        ),
      /unreviewed HTML content/,
    ],
    [
      'false availability',
      previewPath,
      (s) =>
        s.replace(
          new RegExp(`(<article id="mc31-${articleId}"[\\s\\S]*?)(</article>)`),
          '$1Available for sale now$2',
        ),
      /unreviewed HTML content/,
    ],
    [
      'unregistered accessible claim',
      asset.path,
      (s) => s.replace('<svg ', '<svg aria-label="NAV connects directly to the engine" '),
      /unreviewed markup structure/,
    ],
    [
      'unregistered visual connection',
      asset.path,
      (s) => s.replace('</svg>', '<path d="M0 0 L100 100" stroke="black"/></svg>'),
      /unreviewed markup structure/,
    ],
  ]) {
    test(`${asset.id}: ${name}`, async () => {
      await validate(manifest);
      const original = target === previewPath ? preview : await readFile(target, 'utf8');
      const read = (file, encoding) =>
        file === target ? change(original) : readFile(file, encoding);
      await assert.rejects(validate(manifest, read), diagnostic);
      await validate(manifest);
    });
  }
  for (const [name, mutate, diagnostic] of [
    [
      'invalid classification',
      (a) => {
        a.classification = 'BRAND';
      },
      /classification/,
    ],
    [
      'missing concept disclosure',
      (a) => {
        a.concept_disclosure = '';
      },
      /metadata concept_disclosure/,
    ],
    [
      'manifest disagreement',
      (a) => {
        a.category = 'different';
      },
      /metadata category/,
    ],
    [
      'false disclosure',
      (a) => {
        a.concept_disclosure = 'Certified installation';
      },
      /metadata concept_disclosure/,
    ],
    [
      'false source',
      (a) => {
        a.technical_source = 'package.json';
      },
      /metadata technical_source/,
    ],
    [
      'false provenance',
      (a) => {
        a.provenance = 'Certified by a laboratory';
      },
      /metadata provenance/,
    ],
    [
      'false launch',
      (a) => {
        a.target = 'Launch tomorrow';
      },
      /metadata target/,
    ],
    [
      'unregistered regulatory approval',
      (a) => {
        a.regulatory_approval = 'Certified installation approved for sale';
      },
      /metadata fields/,
    ],
  ]) {
    test(`${asset.id}: ${name}`, async () => {
      await validate(manifest);
      const changed = structuredClone(manifest);
      mutate(changed.assets.find((item) => item.id === asset.id));
      await assert.rejects(validate(changed), diagnostic);
      await validate(manifest);
    });
  }
}
