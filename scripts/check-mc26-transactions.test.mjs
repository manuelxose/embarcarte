/**
 * MC-26 transaction domain — unit + 20-case adversarial suite.
 *
 * Every adversarial case asserts a REFUSAL (fail-closed), never a happy path.
 * Positive controls appear only where a guard could over-block. The negative
 * controls at the end prove the suite's own helpers can fail.
 *
 * Case bodies live in mc26-transaction-adversarial-core.mjs (a1…a10) and
 * mc26-transaction-adversarial-domain.mjs (a11…a20); this module registers them,
 * adds the unit cases and exports runConfined() for the confined runner.
 *
 * Run standalone:
 *   node --import ./scripts/marea-landing-ts-register.mjs \
 *     --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
 *     --test --test-isolation=none scripts/check-mc26-transactions.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createFixtures } from './mc26-transaction-fixtures.mjs';
import { defineCoreCases } from './mc26-transaction-adversarial-core.mjs';
import { defineDomainCases } from './mc26-transaction-adversarial-domain.mjs';
import { productionLeakProblems } from './mc26-transaction-guards.mjs';

const CASES = [];
function both(name, fn) {
  CASES.push({ name, fn });
  test(name, fn);
}
export async function runConfined() {
  let pass = 0;
  let fail = 0;
  for (const entry of CASES) {
    try {
      await entry.fn();
      pass += 1;
    } catch (error) {
      fail += 1;
      console.log('FAIL ' + entry.name + ': ' + (error instanceof Error ? error.message : String(error)));
    }
  }
  console.log('MC-26 adversarial tests: ' + pass + '/' + CASES.length + ' passed');
  return fail === 0 && pass > 0 && pass === CASES.length;
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (relative) => import(pathToFileURL(resolve(root, relative)).href);
const readText = (relative) => readFileSync(resolve(root, relative), 'utf8');
const readJson = (relative) => JSON.parse(readText(relative));
const listTree = (relativeRoot) =>
  readdirSync(resolve(root, relativeRoot), { recursive: true })
    .filter((entry) => entry.endsWith('.ts'))
    .map((entry) => `${relativeRoot}/${entry.replace(/\\/g, '/')}`);

const commerce = await load('src/app/marea-commerce/index.ts');
const readiness = await load('src/app/marea-catalog/governance/sku-readiness.ts');
const identity = await load('src/app/marea-catalog/governance/sku-identity.ts');
const editionsContract = readJson('docs/marea/commerce-data/data/product-editions.json');
const bundlesContract = readJson('docs/marea/bundles/bundle-definitions.json');
const blockersContract = readJson('docs/marea/commerce-data/data/blocker-register.json');
const context = { commerce, readiness, identity, editionsContract, bundlesContract, blockersContract, fx: createFixtures(commerce), readText, listTree };

defineCoreCases(both, context);
defineDomainCases(both, context);

// ── unit: vocabulary, gates, counters ──────────────────────────────────────
both('u1 the eight refusal vocabularies match the architecture exactly', () => {
  assert.deepEqual([...commerce.CHECKOUT_REFUSAL_CODES], ['NOT_ORDERABLE', 'UNKNOWN_TARGET', 'TEST_TARGET_IN_PRODUCTION_CONTEXT', 'DUPLICATE_CHECKOUT_ATTEMPT']);
  assert.deepEqual([...commerce.MONEY_REFUSAL_CODES], ['AMOUNT_NOT_INTEGER_MINOR', 'AMOUNT_NOT_POSITIVE', 'CURRENCY_REQUIRED']);
  assert.deepEqual([...commerce.PAYMENT_REFUSAL_CODES], ['UNKNOWN_PAYMENT_STATE', 'ILLEGAL_PAYMENT_TRANSITION', 'MUTATION_REJECTED', 'FORGED_PAYMENT_CONFIRMATION', 'EXPIRED_CHECKOUT_CONFIRMATION', 'DOUBLE_REFUND_REJECTED']);
  assert.deepEqual([...commerce.WEBHOOK_REFUSAL_CODES], ['WEBHOOK_SIGNATURE_MISSING', 'WEBHOOK_SIGNATURE_INVALID', 'WEBHOOK_TIMESTAMP_EXPIRED', 'WEBHOOK_REPLAY']);
  assert.deepEqual([...commerce.RECONCILIATION_REFUSAL_CODES], ['WEBHOOK_UNKNOWN_TRANSACTION', 'WEBHOOK_OUT_OF_ORDER', 'AMOUNT_MISMATCH', 'CURRENCY_MISMATCH']);
  assert.deepEqual([...commerce.INVOICE_REFUSAL_CODES], ['INVOICE_LEGAL_ISSUANCE_PROHIBITED', 'INVOICE_REQUIRES_LEGAL_IDENTITY', 'ILLEGAL_INVOICE_TRANSITION']);
  assert.deepEqual([...commerce.SUBSCRIPTION_REFUSAL_CODES], ['REAL_ENTITLEMENT_GRANT_PROHIBITED', 'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED', 'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED', 'ILLEGAL_SUBSCRIPTION_TRANSITION']);
});
both('u2 external gates and readiness stay at zero orderable', () => {
  assert.equal(readiness.READINESS_FACTS.orderableEditions, 0);
  assert.equal(readiness.READINESS_FACTS.orderableBundles, 0);
  assert.ok(readiness.readinessMatrix().every((decision) => decision.commercialOrderability === 'NOT_ORDERABLE'));
  assert.equal(blockersContract.externalEvidence.priceApproved, 'NONE');
  assert.equal(blockersContract.externalEvidence.testedCompatibilityRows, 0);
  assert.equal(blockersContract.externalEvidence.publicationAuthorized, false);
});
both('u3 the four zero counters are structural, not narrative', () => {
  assert.equal(commerce.CHECKOUT_FACTS.realOrdersCreatable, false);
  assert.equal(commerce.INVOICE_FACTS.legallyIssuedReachable, false);
  assert.equal(commerce.SUBSCRIPTION_FACTS.realSubscriptionsActivated, 0);
  assert.equal(commerce.SUBSCRIPTION_FACTS.realEntitlementsGranted, 0);
  assert.equal(commerce.WEBHOOK_FACTS.signingKeyIsSecret, false);
  assert.equal(commerce.WEBHOOK_FACTS.signatureAlgorithm, 'FNV1A_TEST_ONLY_NON_CRYPTOGRAPHIC');
});

// ── negative controls: the helpers can fail ────────────────────────────────
both('n1 negative controls prove the assertions can fail', () => {
  const expectRefusal = (result, code) => {
    assert.equal(result.ok, false, 'was accepted');
    assert.equal(result.code, code, `refused as ${result.code}`);
  };
  assert.throws(() => expectRefusal({ ok: true }, 'NOT_ORDERABLE'), /was accepted/u);
  assert.throws(() => expectRefusal({ ok: false, code: 'WRONG' }, 'NOT_ORDERABLE'), /refused as WRONG/u);
  assert.throws(() => assert.deepEqual(productionLeakProblems('planted.ts', "const id = 'MC26-TESTONLY-NAV-PRO';"), []), /TESTONLY_ID/u);
  assert.throws(() => assert.equal(productionLeakProblems('clean.ts', 'export const answer = 42;').length, 1));
  assert.throws(() => assert.equal(commerce.SUBSCRIPTION_STATES.some((state) => state.startsWith('REAL_')), true));
  assert.equal(CASES.filter((entry) => /^a\d+ /u.test(entry.name)).length, 20, 'the suite does not register 20 adversarial cases');
});
