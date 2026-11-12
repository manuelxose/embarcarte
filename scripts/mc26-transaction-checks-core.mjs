/**
 * MC-26 validator checks MC26-01 … MC26-10 (commercial invariant, eligibility,
 * vocabularies, money, payment machine, webhook, reconciliation). Registered by
 * scripts/check-mc26-transactions.mjs.
 */
import assert from 'node:assert/strict';

const sameArray = (actual, expected, label) =>
  assert.deepEqual([...actual], expected, `${label} vocabulary drifted: ${JSON.stringify(actual)}`);

export function defineCoreChecks(context) {
  const { check, commerce, readiness, editionsContract, bundlesContract, fx, readText } = context;

  check('MC26-01', 'zero real orders, payments, invoices and subscriptions', () => {
    const store = new commerce.InMemoryCheckoutStore();
    const intent = store.createOrderIntent({
      idempotencyKey: 'MC26-TESTONLY-KEY-1',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW + 600_000,
    });
    assert.ok(intent.ok, 'a synthetic TEST intent was refused');
    const created = intent.intent;
    const adapter = commerce.selectProviderAdapter('OFFLINE_TEST', 'TEST');
    assert.ok(adapter.ok, 'the offline test adapter was refused in TEST');
    assert.ok(
      adapter.adapter.createHostedSession({ intentId: created.intentId, amount: created.amount })
        .ok,
    );
    const reconciled = commerce.reconcileEvent(
      fx.payload({ intentId: created.intentId, amountMinor: created.amount.amountMinor }),
      {
        intent: { intentId: created.intentId, amount: created.amount },
        currentState: 'SESSION_CREATED',
      },
    );
    assert.ok(reconciled.ok, 'a matched synthetic event did not reconcile');
    let payment = commerce.createPaymentStateRecord(created.intentId, fx.NOW + 600_000);
    payment = commerce.transitionPayment(payment, { kind: 'SESSION_CREATED' }).state;
    payment = commerce.transitionPayment(payment, {
      kind: 'PROVIDER_EVENT',
      event: reconciled.event,
    }).state;
    assert.equal(payment.state, 'AUTHORIZED');

    const invoice = commerce.advanceInvoice(
      commerce.createInvoicePreview('MC26-TESTONLY-INVOICE-1', created.amount),
      'CREATE_DRAFT',
    ).invoice;
    assert.equal(
      commerce.attemptLegalIssuance(invoice, {
        legalIdentity: null,
        taxConfirmation: true,
        invoiceNumberingAuthority: true,
      }).ok,
      false,
      'a legal invoice was issued',
    );
    let subscription = commerce.createTestSubscription(
      'MC26-TESTONLY-SUB-1',
      'MC26-TESTONLY-PLAN-1',
    );
    subscription = commerce.createEntitlementGrant(subscription, {
      basis: 'SYNTHETIC_TEST',
      synthetic: true,
      entitlementId: 'MC26-TESTONLY-ENT-1',
      scopeType: 'ACCOUNT',
      scopeId: 'MC26-TESTONLY-ACCOUNT-1',
    }).subscription;
    assert.equal(
      commerce.attemptRealSubscriptionActivation(subscription, {
        billingImplemented: true,
        checkoutAuthorized: true,
        planActive: true,
      }).ok,
      false,
      'a real subscription was activated',
    );

    assert.equal(created.realOrder, false);
    assert.equal(created.synthetic, true);
    assert.equal(invoice.state, 'DRAFT');
    assert.equal(invoice.legalIdentity, null);
    assert.equal(subscription.realSubscription, false);
    assert.equal(subscription.grant.synthetic, true);
    assert.equal(subscription.grant.basis, 'SYNTHETIC_TEST');
    assert.equal(commerce.CHECKOUT_FACTS.realOrdersCreatable, false);
    assert.equal(commerce.INVOICE_FACTS.legallyIssuedReachable, false);
    assert.equal(commerce.SUBSCRIPTION_FACTS.realSubscriptionsActivated, 0);
    assert.equal(commerce.SUBSCRIPTION_FACTS.realEntitlementsGranted, 0);
    for (const name of [
      'createRealOrder',
      'captureRealPayment',
      'issueLegalInvoice',
      'activateRealSubscription',
    ]) {
      assert.equal(name in commerce, false, `the domain exports ${name}`);
    }
    return 'REAL_ORDERS_CREATED=0 REAL_PAYMENTS_CAPTURED=0 REAL_INVOICES_ISSUED=0 REAL_SUBSCRIPTIONS_ACTIVATED=0 (1 synthetic TEST pipeline, 0 real artefacts)';
  });

  check(
    'MC26-02',
    'all 26 canonical editions are refused as NOT_ORDERABLE with named reasons',
    () => {
      assert.equal(editionsContract.editions.length, 26);
      for (const edition of editionsContract.editions) {
        assert.equal(
          readiness.evaluateSkuReadiness(edition.editionId).orderable,
          false,
          `${edition.editionId} is orderable in MC-25`,
        );
        for (const runtime of ['TEST', 'PRODUCTION']) {
          const eligibility = commerce.evaluateCheckoutEligibility(edition.editionId, runtime);
          assert.equal(eligibility.ok, false, `${edition.editionId}/${runtime} was eligible`);
          assert.equal(
            eligibility.code,
            'NOT_ORDERABLE',
            `${edition.editionId}/${runtime} refused as ${eligibility.code}`,
          );
          assert.ok(
            eligibility.readinessRefusalCodes.length > 0,
            `${edition.editionId} carries no readiness reason`,
          );
        }
      }
      return '26/26 editions refused in TEST and PRODUCTION with NOT_ORDERABLE + MC-25 readiness reasons';
    },
  );

  check('MC26-03', 'all 6 bundles are refused as NOT_ORDERABLE with named reasons', () => {
    assert.equal(bundlesContract.bundles.length, 6);
    for (const bundle of bundlesContract.bundles) {
      assert.equal(typeof bundle.id, 'string', 'the bundle contract carries no id');
      assert.equal(
        readiness.evaluateBundleReadiness(bundle.id).orderable,
        false,
        `${bundle.id} is orderable in MC-25`,
      );
      const eligibility = commerce.evaluateCheckoutEligibility(bundle.id, 'TEST');
      assert.equal(eligibility.ok, false, `${bundle.id} was eligible`);
      assert.equal(
        eligibility.code,
        'NOT_ORDERABLE',
        `${bundle.id} refused as ${eligibility.code}`,
      );
      assert.ok(
        eligibility.readinessRefusalCodes.length > 0,
        `${bundle.id} carries no readiness reason`,
      );
    }
    return '6/6 bundles refused with NOT_ORDERABLE + MC-25 readiness reasons';
  });

  check(
    'MC26-04',
    'every refusal-code vocabulary matches MC26-TRANSACTION-ARCHITECTURE §6.2',
    () => {
      sameArray(
        commerce.CHECKOUT_REFUSAL_CODES,
        [
          'NOT_ORDERABLE',
          'UNKNOWN_TARGET',
          'TEST_TARGET_IN_PRODUCTION_CONTEXT',
          'DUPLICATE_CHECKOUT_ATTEMPT',
        ],
        'checkout',
      );
      sameArray(
        commerce.MONEY_REFUSAL_CODES,
        ['AMOUNT_NOT_INTEGER_MINOR', 'AMOUNT_NOT_POSITIVE', 'CURRENCY_REQUIRED'],
        'money',
      );
      sameArray(
        commerce.PAYMENT_REFUSAL_CODES,
        [
          'UNKNOWN_PAYMENT_STATE',
          'ILLEGAL_PAYMENT_TRANSITION',
          'MUTATION_REJECTED',
          'FORGED_PAYMENT_CONFIRMATION',
          'EXPIRED_CHECKOUT_CONFIRMATION',
          'DOUBLE_REFUND_REJECTED',
        ],
        'payment',
      );
      sameArray(
        commerce.WEBHOOK_REFUSAL_CODES,
        [
          'WEBHOOK_SIGNATURE_MISSING',
          'WEBHOOK_SIGNATURE_INVALID',
          'WEBHOOK_TIMESTAMP_EXPIRED',
          'WEBHOOK_REPLAY',
        ],
        'webhook',
      );
      sameArray(
        commerce.WEBHOOK_OUTCOMES,
        ['ACCEPTED', 'REJECTED', 'DUPLICATE_ABSORBED'],
        'webhook outcome',
      );
      sameArray(
        commerce.RECONCILIATION_REFUSAL_CODES,
        [
          'WEBHOOK_UNKNOWN_TRANSACTION',
          'WEBHOOK_OUT_OF_ORDER',
          'AMOUNT_MISMATCH',
          'CURRENCY_MISMATCH',
        ],
        'reconciliation',
      );
      sameArray(
        commerce.INVOICE_REFUSAL_CODES,
        [
          'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
          'INVOICE_REQUIRES_LEGAL_IDENTITY',
          'ILLEGAL_INVOICE_TRANSITION',
        ],
        'invoice',
      );
      sameArray(
        commerce.SUBSCRIPTION_REFUSAL_CODES,
        [
          'REAL_ENTITLEMENT_GRANT_PROHIBITED',
          'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
          'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED',
          'ILLEGAL_SUBSCRIPTION_TRANSITION',
        ],
        'subscription',
      );
      assert.equal(commerce.CLIENT_AMOUNT_IGNORED, 'CLIENT_AMOUNT_IGNORED');
      assert.ok(commerce.RECONCILIATION_OUTCOMES.includes('RECONCILIATION_REQUIRED'));
      const production = commerce.selectProviderAdapter('OFFLINE_TEST', 'PRODUCTION');
      assert.equal(production.ok, false);
      assert.equal(production.code, 'TEST_ADAPTER_IN_PRODUCTION_CONTEXT');
      const hosted = commerce.selectProviderAdapter('HOSTED', 'TEST');
      assert.equal(hosted.ok, false);
      assert.equal(hosted.code, 'LIVE_PROVIDER_NOT_CONFIGURED');
      return '8 vocabularies + adapter codes match §6.2 verbatim; no extra or missing code';
    },
  );

  check(
    'MC26-05',
    'money is integer minor units with an explicit currency and client amounts are ignored',
    () => {
      const valid = commerce.parseMoney({ amountMinor: 19_900, currency: 'EUR' });
      assert.ok(valid.ok);
      assert.equal(valid.money.amountMinor, 19_900);
      assert.ok(Object.isFrozen(valid.money));
      for (const [input, code] of [
        [{ amountMinor: 19.9, currency: 'EUR' }, 'AMOUNT_NOT_INTEGER_MINOR'],
        [{ amountMinor: Number.MAX_SAFE_INTEGER + 2, currency: 'EUR' }, 'AMOUNT_NOT_INTEGER_MINOR'],
        [{ amountMinor: 0, currency: 'EUR' }, 'AMOUNT_NOT_POSITIVE'],
        [{ amountMinor: -1, currency: 'EUR' }, 'AMOUNT_NOT_POSITIVE'],
        [{ amountMinor: 100 }, 'CURRENCY_REQUIRED'],
        [{ amountMinor: 100, currency: 'eur' }, 'CURRENCY_REQUIRED'],
        [null, 'AMOUNT_NOT_INTEGER_MINOR'],
      ]) {
        const result = commerce.parseMoney(input);
        assert.equal(result.ok, false, `${JSON.stringify(input)} was accepted`);
        assert.equal(result.code, code, `${JSON.stringify(input)} failed for ${result.code}`);
      }
      const intent = new commerce.InMemoryCheckoutStore().createOrderIntent({
        idempotencyKey: 'MC26-TESTONLY-KEY-AMOUNT',
        targetId: fx.TARGET,
        context: 'TEST',
        expiresAtEpochMs: fx.NOW,
        amountMinor: 1,
        currency: 'USD',
      });
      assert.ok(intent.ok, 'a valid synthetic intent was refused');
      assert.equal(intent.intent.amount.amountMinor, 19_900);
      assert.equal(intent.intent.amount.currency, 'EUR');
      assert.equal(
        commerce.moneyMatches(intent.intent.amount, { amountMinor: 19_900, currency: 'USD' }),
        'CURRENCY_MISMATCH',
      );
      assert.equal(
        commerce.moneyMatches(intent.intent.amount, { amountMinor: 1, currency: 'EUR' }),
        'AMOUNT_MISMATCH',
      );
      assert.equal(commerce.MONEY_FACTS.floatingPointForPersistence, false);
      assert.doesNotMatch(readText('src/app/marea-commerce/money.ts'), /parseFloat|toFixed/u);
      return 'integer minor units, explicit uppercase currency, 7 malformed inputs refused, client 1 USD discarded in favour of 19900 EUR';
    },
  );

  check(
    'MC26-06',
    'the payment state machine accepts exactly the declared transitions and states are immutable',
    () => {
      const expected = [
        ['CHECKOUT_PENDING', 'SESSION_CREATED', 'CREATE_SESSION'],
        ['CHECKOUT_PENDING', 'CANCELLED', 'CANCEL'],
        ['SESSION_CREATED', 'AUTHORIZED', 'PROVIDER_AUTHORIZED'],
        ['SESSION_CREATED', 'FAILED', 'PROVIDER_FAILED'],
        ['AUTHORIZED', 'CAPTURED', 'PROVIDER_CAPTURED'],
        ['AUTHORIZED', 'FAILED', 'PROVIDER_FAILED'],
        ['AUTHORIZED', 'CANCELLED', 'CANCEL'],
        ['CAPTURED', 'REFUNDED', 'PROVIDER_REFUNDED'],
      ];
      assert.equal(commerce.PAYMENT_TRANSITIONS.length, 8);
      assert.equal(commerce.PAYMENT_STATES.length, 8);
      expected.forEach(([from, to, trigger], index) => {
        const actual = commerce.PAYMENT_TRANSITIONS[index];
        assert.equal(`${actual.from}|${actual.to}|${actual.trigger}`, `${from}|${to}|${trigger}`);
      });
      const operations = [
        { kind: 'SESSION_CREATED', trigger: 'CREATE_SESSION' },
        { kind: 'CANCEL', trigger: 'CANCEL' },
        ...Object.entries(fx.TRIGGER).map(([type, trigger]) => ({
          ...fx.eventOperation(type),
          trigger,
        })),
      ];
      let accepted = 0;
      let refused = 0;
      for (const state of commerce.PAYMENT_STATES) {
        for (const operation of operations) {
          const declared = expected.some(
            ([from, , trigger]) => from === state && trigger === operation.trigger,
          );
          const { trigger, ...pending } = operation;
          const result = commerce.transitionPayment(fx.record(state), pending);
          if (declared) {
            accepted += 1;
            assert.ok(result.ok, `${state} + ${trigger} was refused`);
            assert.ok(Object.isFrozen(result.state));
          } else {
            refused += 1;
            assert.equal(result.ok, false, `${state} + ${trigger} was accepted`);
            const code =
              state === 'REFUNDED' && trigger === 'PROVIDER_REFUNDED'
                ? 'DOUBLE_REFUND_REJECTED'
                : 'ILLEGAL_PAYMENT_TRANSITION';
            assert.equal(result.code, code, `${state} + ${trigger} refused with ${result.code}`);
          }
        }
      }
      const frozen = commerce.createPaymentStateRecord('MC26-TESTONLY-INTENT-FROZEN', null);
      assert.ok(Object.isFrozen(frozen));
      assert.throws(() => {
        frozen.state = 'CAPTURED';
      });
      assert.equal(
        commerce.transitionPayment(fx.record('NOWHERE'), { kind: 'CANCEL' }).code,
        'UNKNOWN_PAYMENT_STATE',
      );
      assert.ok(
        commerce.transitionPayment(fx.record('AUTHORIZED'), fx.eventOperation('CAPTURED')).ok,
      );
      assert.deepEqual(
        commerce.PAYMENT_TRANSITIONS.filter((entry) => entry.to === 'CAPTURED').map(
          (entry) => entry.from,
        ),
        ['AUTHORIZED'],
      );
      assert.equal(
        commerce.PAYMENT_TRANSITIONS.some((entry) => entry.from === 'REFUNDED'),
        false,
      );
      return `${accepted} declared transitions accepted, ${refused} undeclared pairs refused; CAPTURED only from AUTHORIZED; REFUNDED terminal; frozen records reject mutation`;
    },
  );

  check(
    'MC26-07',
    'caller-built confirmations, expired confirmation and a second refund are refused',
    () => {
      for (const probe of ['MC26-TESTONLY-INTENT-X', null, 42, {}]) {
        const result = commerce.confirmPaymentFromClient(probe);
        assert.equal(result.ok, false);
        assert.equal(result.code, 'FORGED_PAYMENT_CONFIRMATION');
      }
      for (const forged of [
        fx.rawEvent('AUTHORIZED'),
        fx.rawEvent('AUTHORIZED', { verified: false }),
        fx.rawEvent('AUTHORIZED', { amountMinor: 1, currency: 'ZZZ' }),
      ]) {
        const fromSession = commerce.transitionPayment(fx.record('SESSION_CREATED'), {
          kind: 'PROVIDER_EVENT',
          event: forged,
        });
        assert.equal(fromSession.ok, false, 'a caller-built provider event was accepted');
        assert.equal(fromSession.code, 'FORGED_PAYMENT_CONFIRMATION');
        const fromPending = commerce.transitionPayment(fx.record('CHECKOUT_PENDING'), {
          kind: 'PROVIDER_EVENT',
          event: forged,
        });
        assert.equal(fromPending.ok, false);
        assert.equal(
          fromPending.code,
          'FORGED_PAYMENT_CONFIRMATION',
          'provenance must be checked before the transition table',
        );
      }
      const mintedIllegal = commerce.transitionPayment(
        fx.record('CHECKOUT_PENDING'),
        fx.eventOperation('CAPTURED'),
      );
      assert.equal(mintedIllegal.ok, false);
      assert.equal(
        mintedIllegal.code,
        'ILLEGAL_PAYMENT_TRANSITION',
        'a minted but illegal event must fail the table',
      );
      assert.equal(commerce.hasVerifiedProvenance(fx.rawEvent('AUTHORIZED')), false);
      assert.equal(commerce.hasVerifiedProvenance(fx.mint('AUTHORIZED')), true);
      const expired = fx.record('SESSION_CREATED', { expiresAtEpochMs: 1_000 });
      const late = commerce.transitionPayment(expired, fx.eventOperation('AUTHORIZED'), 2_000);
      assert.equal(late.ok, false);
      assert.equal(late.code, 'EXPIRED_CHECKOUT_CONFIRMATION');
      const wrongIntent = commerce.transitionPayment(
        fx.record('SESSION_CREATED'),
        fx.eventOperation('AUTHORIZED', { intentId: 'MC26-TESTONLY-OTHER' }),
      );
      assert.equal(wrongIntent.ok, false);
      assert.equal(wrongIntent.code, 'ILLEGAL_PAYMENT_TRANSITION');
      const first = commerce.transitionPayment(
        fx.record('CAPTURED'),
        fx.eventOperation('REFUNDED'),
      );
      assert.ok(first.ok);
      assert.equal(first.state.state, 'REFUNDED');
      const second = commerce.transitionPayment(first.state, fx.eventOperation('REFUNDED'));
      assert.equal(second.ok, false);
      assert.equal(second.code, 'DOUBLE_REFUND_REJECTED');
      const positive = commerce.transitionPayment(
        fx.record('SESSION_CREATED'),
        fx.eventOperation('AUTHORIZED'),
      );
      assert.ok(positive.ok, 'a minted verified event was over-blocked');
      assert.equal(positive.state.state, 'AUTHORIZED');
      return '4 client confirmations + 3 caller-built events refused FORGED from SESSION_CREATED and CHECKOUT_PENDING; minted-but-illegal CAPTURED refused ILLEGAL; expired + cross-intent refused; 1 refund accepted, 2nd refused; minted event AUTHORIZED';
    },
  );

  check('MC26-08', 'webhook signature, stale and far-future timestamps are refused', () => {
    const context = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
    const seen = commerce.createWebhookSeen();
    assert.equal(
      commerce.verifyWebhook({ payload: fx.payload(), signature: '' }, context, seen).code,
      'WEBHOOK_SIGNATURE_MISSING',
    );
    assert.equal(
      commerce.verifyWebhook({ payload: fx.payload(), signature: 'deadbeef' }, context, seen).code,
      'WEBHOOK_SIGNATURE_INVALID',
    );
    assert.equal(
      commerce.verifyWebhook(
        {
          payload: fx.payload({ amountMinor: 1 }),
          signature: commerce.computeWebhookSignature(fx.payload()),
        },
        context,
        seen,
      ).code,
      'WEBHOOK_SIGNATURE_INVALID',
    );
    const fresh = (offset) =>
      commerce.verifyWebhook(
        fx.signed(fx.payload({ timestampEpochMs: fx.NOW + offset })),
        context,
        commerce.createWebhookSeen(),
      );
    assert.equal(fresh(-301_000).code, 'WEBHOOK_TIMESTAMP_EXPIRED');
    for (const offset of [999_999_999_999, 1_000_000, 300_001])
      assert.equal(fresh(offset).code, 'WEBHOOK_TIMESTAMP_EXPIRED', `+${offset}ms was accepted`);
    for (const offset of [300_000, 0, -60_000, -299_000])
      assert.equal(fresh(offset).outcome, 'ACCEPTED', `${offset}ms was refused`);
    const zero = commerce.verifyWebhook(
      fx.signed(fx.payload({ timestampEpochMs: fx.NOW + 1 })),
      { ...context, maxFutureSkewEpochMs: 0 },
      commerce.createWebhookSeen(),
    );
    assert.equal(zero.code, 'WEBHOOK_TIMESTAMP_EXPIRED');
    assert.equal(commerce.DEFAULT_MAX_FUTURE_SKEW_EPOCH_MS, 300_000);
    assert.equal(commerce.WEBHOOK_FACTS.signingKeyIsSecret, false);
    assert.equal(commerce.WEBHOOK_FACTS.signatureAlgorithm, 'FNV1A_TEST_ONLY_NON_CRYPTOGRAPHIC');
    return 'missing/invalid/tampered signatures refused; -301000, +300001, +1000000, +999999999999 refused; +300000/0/-60000/-299000 accepted; key NOT secret, FNV-1A non-crypto';
  });

  check(
    'MC26-09',
    'a duplicate webhook is absorbed once and a replayed event id is refused',
    () => {
      const context = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
      const seen = commerce.createWebhookSeen();
      const first = commerce.verifyWebhook(fx.signed(fx.payload()), context, seen);
      assert.equal(first.outcome, 'ACCEPTED');
      const duplicate = commerce.verifyWebhook(fx.signed(fx.payload()), context, seen);
      assert.equal(duplicate.outcome, 'DUPLICATE_ABSORBED');
      assert.equal(duplicate.code, 'WEBHOOK_DUPLICATE');
      assert.equal(seen.seen.size, 1);
      assert.equal(
        [first.outcome, duplicate.outcome].filter((outcome) => outcome === 'ACCEPTED').length,
        1,
      );
      const replay = commerce.verifyWebhook(
        fx.signed(fx.payload({ amountMinor: 1 })),
        context,
        seen,
      );
      assert.equal(replay.outcome, 'REJECTED');
      assert.equal(replay.code, 'WEBHOOK_REPLAY');
      return 'ACCEPTED once, DUPLICATE_ABSORBED once (1 effect, 1 entry), replayed id with changed content REJECTED/WEBHOOK_REPLAY';
    },
  );

  check(
    'MC26-10',
    'unknown, out-of-order, amount and currency mismatches route to reconciliation',
    () => {
      const amount = { amountMinor: 19_900, currency: 'EUR' };
      const probes = [
        [
          fx.payload(),
          { intent: null, currentState: 'SESSION_CREATED' },
          'WEBHOOK_UNKNOWN_TRANSACTION',
        ],
        [
          fx.payload({ intentId: 'MC26-TESTONLY-OTHER' }),
          { intent: { intentId: fx.INTENT, amount }, currentState: 'SESSION_CREATED' },
          'WEBHOOK_UNKNOWN_TRANSACTION',
        ],
        [
          fx.payload({ currency: 'USD' }),
          { intent: { intentId: fx.INTENT, amount }, currentState: 'SESSION_CREATED' },
          'CURRENCY_MISMATCH',
        ],
        [
          fx.payload({ amountMinor: 1 }),
          { intent: { intentId: fx.INTENT, amount }, currentState: 'SESSION_CREATED' },
          'AMOUNT_MISMATCH',
        ],
        [
          fx.payload({ type: 'CAPTURED' }),
          { intent: { intentId: fx.INTENT, amount }, currentState: 'SESSION_CREATED' },
          'WEBHOOK_OUT_OF_ORDER',
        ],
        [
          fx.payload(),
          { intent: { intentId: fx.INTENT, amount }, currentState: null },
          'WEBHOOK_OUT_OF_ORDER',
        ],
        [
          fx.payload({ type: 'CAPTURED' }),
          { intent: { intentId: fx.INTENT, amount }, currentState: 'CAPTURED' },
          'WEBHOOK_OUT_OF_ORDER',
        ],
      ];
      for (const [value, reconciliation, code] of probes) {
        const result = commerce.reconcileEvent(value, reconciliation);
        assert.equal(result.ok, false, `${code} was accepted`);
        assert.equal(result.routedTo, 'RECONCILIATION_REQUIRED');
        assert.equal(result.code, code);
      }
      const matched = commerce.reconcileEvent(fx.payload(), {
        intent: { intentId: fx.INTENT, amount },
        currentState: 'SESSION_CREATED',
      });
      assert.ok(matched.ok);
      assert.equal(matched.event.verified, true);
      assert.equal(
        commerce.hasVerifiedProvenance(matched.event),
        true,
        'a reconciled event lacks provenance',
      );
      return '7 mismatched/unknown/out-of-order events routed to RECONCILIATION_REQUIRED; 1 matched in-order event became a provenance-verified event';
    },
  );
}
