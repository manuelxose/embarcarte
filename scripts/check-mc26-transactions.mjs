#!/usr/bin/env node
/**
 * MC-26 transaction validator.
 *
 * Verifies the delivered transaction domain against the normative contracts
 * (MC26-SCOPE-CONTRACT.md, MC26-TRANSACTION-ARCHITECTURE.md,
 * MC26-ACCEPTANCE-MATRIX.md) and proves the zero commercial invariant. Read-only:
 * no writes, no network, no clock (fixed epoch fixtures). Exits 1 when any check
 * fails.
 *
 * Check bodies live in mc26-transaction-checks-core.mjs (MC26-01…10) and
 * mc26-transaction-checks-domain.mjs (MC26-11…20) so each file stays reviewable.
 * A green run is evidence for exactly the printed statements. It is NOT evidence
 * of a live provider, a durable database, legal issuance, payment readiness or
 * network/read isolation.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

import {
  DOMAIN_ROOT,
  PRODUCTION_ROOTS,
  domainSourceProblems,
  isProductionSource,
  productionLeakProblems,
} from './mc26-transaction-guards.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
register('./marea-landing-ts-loader.mjs', import.meta.url);

const checks = [];
function check(id, title, run) {
  try {
    checks.push({ id, title, pass: true, detail: run() ?? '' });
  } catch (error) {
    checks.push({
      id,
      title,
      pass: false,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
const readText = (relative) => readFileSync(resolve(root, relative), 'utf8');
const readJson = (relative) => JSON.parse(readText(relative));
const listTree = (relativeRoot) =>
  readdirSync(resolve(root, relativeRoot), { recursive: true })
    .filter((entry) => entry.endsWith('.ts'))
    .map((entry) => `${relativeRoot}/${entry.replace(/\\/g, '/')}`);
// Optional built-output scan: only a real PRODUCTION build can leak payment test
// symbols into a public bundle. `dist/` also holds the INTERNAL preview builds
// (for example dist/marea-landing-preview, which intentionally renders the
// transaction preview and therefore contains these symbols); scanning those
// would conflate an internal screen with a public bundle. Only the production
// application output is scanned. No build present is reported, never assumed safe.
const listBuilt = () => {
  const dist = resolve(root, 'dist');
  if (!existsSync(dist)) return [];
  const productionOutputs = readdirSync(dist, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.includes('preview'));
  return productionOutputs.flatMap((name) =>
    readdirSync(resolve(dist, name), { recursive: true })
      .filter((entry) => /\.(?:m?js)$/u.test(entry))
      .map((entry) => `dist/${name}/${entry.replace(/\\/g, '/')}`),
  );
};

const commerce = await import('../src/app/marea-commerce/index.ts');
const readiness = await import('../src/app/marea-catalog/governance/sku-readiness.ts');
const { createFixtures } = await import('./mc26-transaction-fixtures.mjs');
const { defineCoreChecks } = await import('./mc26-transaction-checks-core.mjs');
const { defineDomainChecks } = await import('./mc26-transaction-checks-domain.mjs');

const context = {
  check,
  commerce,
  readiness,
  editionsContract: readJson('docs/marea/commerce-data/data/product-editions.json'),
  bundlesContract: readJson('docs/marea/bundles/bundle-definitions.json'),
  blockersContract: readJson('docs/marea/commerce-data/data/blocker-register.json'),
  fx: createFixtures(commerce),
  readText,
  listTree,
  listBuilt,
  domainSourceProblems,
  productionLeakProblems,
  isProductionSource,
  DOMAIN_ROOT,
  PRODUCTION_ROOTS,
};
defineCoreChecks(context);
defineDomainChecks(context);

const failed = checks.filter((item) => !item.pass);
for (const item of checks) {
  console.log(`${item.pass ? 'PASS' : 'FAIL'} ${item.id} — ${item.title}`);
  if (item.detail) console.log(`     ${item.detail}`);
}
console.log(
  `\nMC-26 transaction validator: ${checks.length - failed.length}/${checks.length} ${failed.length === 0 ? 'PASS' : 'FAIL'}`,
);

// The confined runner imports this module in-process and calls runConfined();
// `exitCode` (not process.exit) keeps that observation possible.
export function runConfined() {
  return failed.length === 0 && checks.length === 20;
}
if (failed.length > 0) process.exitCode = 1;
