/**
 * MC-26 adversarial cases a11 … a20. Every case asserts a REFUSAL
 * (fail-closed). Registered by scripts/check-mc26-transactions.test.mjs via
 * defineDomainCases(both, context).
 */
import assert from 'node:assert/strict';

import {
  DOMAIN_ROOT,
  PRODUCTION_ROOTS,
  isProductionSource,
  domainSourceProblems,
  productionLeakProblems,
} from './mc26-transaction-guards.mjs';

export function defineDomainCases(both, context) {
  const { commerce, fx, readText } = context;
  const expectRefusal = (result, code, label) => {
    assert.equal(result.ok, false, `${label}: was accepted`);
    assert.equal(result.code, code, `${label}: refused as ${result.code}, expected ${code}`);
  };
  const listTree = (relativeRoot) => (context.listTree ? context.listTree(relativeRoot) : []);
  const scanDomain = (paths) => paths.flatMap((path) => domainSourceProblems(path, readText(path)));
  const scanProduction = (paths) =>
    paths.flatMap((path) => productionLeakProblems(path, readText(path)));

  both('a11 a replayed webhook event id is refused', () => {
    const seen = commerce.createWebhookSeen();
    const verifyContext = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
    assert.equal(
      commerce.verifyWebhook(fx.signed(fx.payload()), verifyContext, seen).outcome,
      'ACCEPTED',
    );
    const replay = commerce.verifyWebhook(
      fx.signed(fx.payload({ amountMinor: 1 })),
      verifyContext,
      seen,
    );
    assert.equal(replay.outcome, 'REJECTED');
    assert.equal(replay.code, 'WEBHOOK_REPLAY');
    assert.equal(
      commerce.verifyWebhook(fx.signed(fx.payload()), verifyContext, seen).outcome,
      'DUPLICATE_ABSORBED',
    );
  });

  both('a12 a missing or invalid webhook signature is refused', () => {
    const verifyContext = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
    const seen = commerce.createWebhookSeen();
    assert.equal(
      commerce.verifyWebhook({ payload: fx.payload(), signature: '' }, verifyContext, seen).code,
      'WEBHOOK_SIGNATURE_MISSING',
    );
    assert.equal(
      commerce.verifyWebhook(
        { payload: fx.payload(), signature: 'not-a-signature' },
        verifyContext,
        seen,
      ).code,
      'WEBHOOK_SIGNATURE_INVALID',
    );
    assert.equal(
      commerce.verifyWebhook(
        {
          payload: fx.payload({ amountMinor: 1 }),
          signature: commerce.computeWebhookSignature(fx.payload()),
        },
        verifyContext,
        seen,
      ).code,
      'WEBHOOK_SIGNATURE_INVALID',
    );
    assert.equal(
      commerce.verifyWebhook(fx.signed(fx.payload()), verifyContext, seen).outcome,
      'ACCEPTED',
    );
  });

  both('a13 out-of-order payment events route to reconciliation, not to confirmed', () => {
    const amount = { amountMinor: 19_900, currency: 'EUR' };
    for (const [value, currentState, code] of [
      [fx.payload({ type: 'CAPTURED' }), 'SESSION_CREATED', 'WEBHOOK_OUT_OF_ORDER'],
      [fx.payload({ type: 'REFUNDED' }), 'AUTHORIZED', 'WEBHOOK_OUT_OF_ORDER'],
      [fx.payload({ type: 'CAPTURED' }), 'CAPTURED', 'WEBHOOK_OUT_OF_ORDER'],
      [fx.payload({ type: 'AUTHORIZED' }), 'CHECKOUT_PENDING', 'WEBHOOK_OUT_OF_ORDER'],
    ]) {
      const result = commerce.reconcileEvent(value, {
        intent: { intentId: fx.INTENT, amount },
        currentState,
      });
      assert.equal(result.ok, false, `${code} was accepted`);
      assert.equal(result.routedTo, 'RECONCILIATION_REQUIRED');
      assert.equal(result.code, code);
    }
    const unknown = commerce.reconcileEvent(fx.payload(), {
      intent: null,
      currentState: 'SESSION_CREATED',
    });
    assert.equal(unknown.code, 'WEBHOOK_UNKNOWN_TRANSACTION');
    assert.equal(unknown.routedTo, 'RECONCILIATION_REQUIRED');
  });

  both('a14 an expired checkout confirmation is refused', () => {
    const expired = fx.record('SESSION_CREATED', { expiresAtEpochMs: 1_000 });
    expectRefusal(
      commerce.transitionPayment(expired, fx.eventOperation('AUTHORIZED'), 1_001),
      'EXPIRED_CHECKOUT_CONFIRMATION',
      'expired confirmation',
    );
    assert.ok(
      commerce.transitionPayment(expired, fx.eventOperation('AUTHORIZED'), 1_000).ok,
      'a confirmation exactly at expiry was over-blocked',
    );
    assert.equal(
      commerce.transitionPayment(
        fx.record('SESSION_CREATED', { expiresAtEpochMs: 1_000 }),
        fx.eventOperation('AUTHORIZED'),
        2_000,
      ).code,
      'EXPIRED_CHECKOUT_CONFIRMATION',
    );
    assert.equal(
      commerce.transitionPayment(fx.record('CHECKOUT_PENDING'), { kind: 'CANCEL' }).ok,
      true,
      'a pending intent could not be cancelled',
    );
  });

  both('a15 a double refund is refused', () => {
    const first = commerce.transitionPayment(fx.record('CAPTURED'), fx.eventOperation('REFUNDED'));
    assert.ok(first.ok);
    expectRefusal(
      commerce.transitionPayment(first.state, fx.eventOperation('REFUNDED')),
      'DOUBLE_REFUND_REJECTED',
      'second refund',
    );
    expectRefusal(
      commerce.transitionPayment(fx.record('AUTHORIZED'), fx.eventOperation('REFUNDED')),
      'ILLEGAL_PAYMENT_TRANSITION',
      'refund before capture',
    );
    assert.equal(
      commerce.PAYMENT_TRANSITIONS.some((entry) => entry.from === 'REFUNDED'),
      false,
    );
  });

  both('a16 unauthorized subscription activation is refused', () => {
    const subscription = commerce.createTestSubscription(
      'MC26-TESTONLY-SUB-A16',
      'MC26-TESTONLY-PLAN-1',
    );
    for (const activationContext of [
      { billingImplemented: true, checkoutAuthorized: true, planActive: true },
      { billingImplemented: false, checkoutAuthorized: false, planActive: false },
      { billingImplemented: true, checkoutAuthorized: false, planActive: true },
    ]) {
      expectRefusal(
        commerce.attemptRealSubscriptionActivation(subscription, activationContext),
        'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
        'real activation',
      );
    }
    expectRefusal(
      commerce.transitionSubscription(subscription, 'ACTIVATE_REAL'),
      'ILLEGAL_SUBSCRIPTION_TRANSITION',
      'undeclared transition',
    );
    assert.equal(subscription.realSubscription, false);
    assert.equal(
      commerce.SUBSCRIPTION_STATES.some((state) => state.startsWith('REAL_')),
      false,
    );
  });

  both('a17 a real entitlement from a synthetic test is refused', () => {
    const subscription = commerce.createTestSubscription(
      'MC26-TESTONLY-SUB-A17',
      'MC26-TESTONLY-PLAN-1',
    );
    for (const request of [
      { basis: 'PURCHASE', synthetic: false },
      { basis: 'CONTRACT', synthetic: true },
      { basis: 'MIGRATION', synthetic: false },
      { basis: 'SYNTHETIC_TEST', synthetic: false },
    ]) {
      expectRefusal(
        commerce.createEntitlementGrant(subscription, {
          ...request,
          entitlementId: 'X',
          scopeType: 'ACCOUNT',
          scopeId: 'Y',
        }),
        'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED',
        `${request.basis}/${request.synthetic}`,
      );
    }
    expectRefusal(
      commerce.createEntitlementGrant(
        { ...subscription, synthetic: false },
        {
          basis: 'PURCHASE',
          synthetic: true,
          entitlementId: 'X',
          scopeType: 'ACCOUNT',
          scopeId: 'Y',
        },
      ),
      'REAL_ENTITLEMENT_GRANT_PROHIBITED',
      'forged non-synthetic subscription',
    );
    const granted = commerce.createEntitlementGrant(subscription, {
      basis: 'SYNTHETIC_TEST',
      synthetic: true,
      entitlementId: 'MC26-TESTONLY-ENT-A17',
      scopeType: 'ACCOUNT',
      scopeId: 'MC26-TESTONLY-ACCOUNT-A17',
    });
    assert.ok(granted.ok);
    assert.equal(granted.subscription.grant.basis, 'SYNTHETIC_TEST');
    assert.equal(granted.subscription.grant.synthetic, true);
    assert.equal(granted.subscription.state, 'TEST_ENTITLEMENT_GRANTED');
  });

  both('a18 a real invoice without legal identity is refused', () => {
    const preview = commerce.createInvoicePreview('MC26-TESTONLY-INVOICE-A18', {
      amountMinor: 19_900,
      currency: 'EUR',
    });
    assert.equal(preview.legalIdentity, null);
    expectRefusal(
      commerce.attemptLegalIssuance(preview, {
        legalIdentity: null,
        taxConfirmation: true,
        invoiceNumberingAuthority: true,
      }),
      'INVOICE_REQUIRES_LEGAL_IDENTITY',
      'no legal identity',
    );
    expectRefusal(
      commerce.attemptLegalIssuance(
        { ...preview, legalIdentity: 'FORGED-SELLER' },
        { legalIdentity: 'FORGED-SELLER', taxConfirmation: true, invoiceNumberingAuthority: true },
      ),
      'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
      'forged legal identity',
    );
    expectRefusal(
      commerce.advanceInvoice(preview, 'LEGALLY_ISSUED'),
      'ILLEGAL_INVOICE_TRANSITION',
      'direct issuance',
    );
    assert.equal(
      commerce.INVOICE_TRANSITIONS.some((entry) => entry.to === 'LEGALLY_ISSUED'),
      false,
    );
    assert.equal(commerce.INVOICE_FACTS.legallyIssuedReachable, false);
  });

  both('a19 the test adapter cannot be selected in a production context', () => {
    expectRefusal(
      commerce.selectProviderAdapter('OFFLINE_TEST', 'PRODUCTION'),
      'TEST_ADAPTER_IN_PRODUCTION_CONTEXT',
      'offline adapter in production',
    );
    for (const selection of ['HOSTED', 'live', null, 42]) {
      expectRefusal(
        commerce.selectProviderAdapter(selection, 'TEST'),
        'LIVE_PROVIDER_NOT_CONFIGURED',
        `selection ${String(selection)}`,
      );
    }
    const selected = commerce.selectProviderAdapter('OFFLINE_TEST', 'TEST');
    assert.ok(selected.ok);
    assert.equal(selected.adapter.networkCapable, false);
    assert.equal(selected.adapter.isTestAdapter, true);
    assert.equal(commerce.TEST_ADAPTER_FACTS.networkCallsMade, 0);
    assert.equal(commerce.TEST_ADAPTER_FACTS.selectableInProduction, false);
    assert.deepEqual(scanDomain(listTree(DOMAIN_ROOT)), []);
  });

  both('a20 production-bundle payment test leakage is detected and fails', () => {
    const productionFiles = PRODUCTION_ROOTS.flatMap((relative) => listTree(relative)).filter(
      isProductionSource,
    );
    assert.ok(productionFiles.length > 50, `production scan too small (${productionFiles.length})`);
    assert.deepEqual(
      scanProduction(productionFiles),
      [],
      'a production source leaks the transaction domain',
    );
    const planted = [
      'import { evaluateCheckoutEligibility } from "../marea-commerce/checkout-eligibility";',
      "const target = 'MC26-TESTONLY-NAV-PRO'; const pay = confirmPaymentFromClient('x');",
    ].flatMap((line) => productionLeakProblems('planted.ts', line));
    assert.ok(planted.length >= 3, `the leak detector missed a planted leak (${planted.length})`);
    assert.ok(planted.some((finding) => finding.includes('DOMAIN_IMPORT')));
    assert.ok(planted.some((finding) => finding.includes('TESTONLY_ID')));
    assert.ok(planted.some((finding) => finding.includes('TEST_FUNCTION')));
    assert.deepEqual(productionLeakProblems('clean.ts', 'export const answer = 42;'), []);
  });
}
