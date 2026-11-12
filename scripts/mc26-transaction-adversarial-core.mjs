/**
 * MC-26 adversarial cases a1 … a10. Every case asserts a REFUSAL (fail-closed);
 * positive controls appear only where a guard could over-block. Registered by
 * scripts/check-mc26-transactions.test.mjs via defineCoreCases(both, context).
 */
import assert from 'node:assert/strict';

export function defineCoreCases(both, context) {
  const { commerce, readiness, identity, editionsContract, bundlesContract, fx } = context;
  const expectRefusal = (result, code, label) => {
    assert.equal(result.ok, false, `${label}: was accepted`);
    assert.equal(result.code, code, `${label}: refused as ${result.code}, expected ${code}`);
  };

  both('a1 NOT_ORDERABLE SKU checkout is refused before any payable session', () => {
    for (const edition of editionsContract.editions) {
      for (const runtime of ['TEST', 'PRODUCTION']) {
        expectRefusal(
          commerce.evaluateCheckoutEligibility(edition.editionId, runtime),
          'NOT_ORDERABLE',
          `${edition.editionId}/${runtime}`,
        );
      }
    }
    for (const bundle of bundlesContract.bundles) {
      assert.equal(typeof bundle.id, 'string', 'the bundle contract carries no id');
      expectRefusal(
        commerce.evaluateCheckoutEligibility(bundle.id, 'TEST'),
        'NOT_ORDERABLE',
        bundle.id,
      );
    }
    const store = new commerce.InMemoryCheckoutStore();
    expectRefusal(
      store.createOrderIntent({
        idempotencyKey: 'MC26-TESTONLY-KEY-A1',
        targetId: 'NAV-ESSENTIAL',
        context: 'TEST',
        expiresAtEpochMs: fx.NOW,
      }),
      'NOT_ORDERABLE',
      'real edition intent',
    );
    assert.equal(store.intentCount, 0, 'a refused target created an order intent');
  });

  both('a2 unknown SKU identity is refused', () => {
    for (const probe of [
      null,
      undefined,
      '',
      'NAV-NOPE',
      42,
      {},
      [],
      'nav-essential',
      'NAV-ESSENTIAL ',
    ]) {
      expectRefusal(
        commerce.evaluateCheckoutEligibility(probe, 'TEST'),
        'UNKNOWN_TARGET',
        String(probe),
      );
    }
    expectRefusal(
      commerce.evaluateCheckoutEligibility('MC26-TESTONLY-UNKNOWN', 'TEST'),
      'UNKNOWN_TARGET',
      'unknown test target',
    );
    expectRefusal(
      commerce.evaluateCheckoutEligibility('MC26-TESTONLY-UNKNOWN', 'PRODUCTION'),
      'TEST_TARGET_IN_PRODUCTION_CONTEXT',
      'test target in production',
    );
  });

  both('a3 a forged approved SKU is refused', () => {
    for (const forged of [
      'MAREA-NAV-ESSENTIAL-001',
      'SKU-CAND-NAV-ESSENTIAL',
      'APPROVED-MERCHANT-SKU-1',
      'MAREA-TESTONLY-NAV-PRO',
    ]) {
      expectRefusal(commerce.evaluateCheckoutEligibility(forged, 'TEST'), 'UNKNOWN_TARGET', forged);
    }
    const merchant = identity.resolveMerchantSku('MAREA-NAV-ESSENTIAL-001');
    assert.equal(merchant.kind, 'UNKNOWN_IDENTITY');
    assert.equal(merchant.reason, 'NO_APPROVED_MERCHANT_SKU_REGISTRY');
    assert.equal(identity.MERCHANT_SKU_APPROVALS.length, 0);
    assert.ok(Object.isFrozen(identity.MERCHANT_SKU_APPROVALS));
    assert.throws(() => identity.MERCHANT_SKU_APPROVALS.push({ code: 'FORGED' }));
  });

  both('a4 a forged readiness response cannot make a target orderable', () => {
    assert.equal(
      commerce.evaluateCheckoutEligibility.length,
      2,
      'eligibility accepts an injectable facts parameter',
    );
    assert.equal(
      readiness.evaluateSkuReadiness.length,
      1,
      'readiness accepts a caller-supplied facts parameter',
    );
    expectRefusal(
      commerce.evaluateCheckoutEligibility(
        { editionId: 'NAV-ESSENTIAL', orderable: true, commercialOrderability: 'ORDERABLE' },
        'TEST',
      ),
      'UNKNOWN_TARGET',
      'forged decision object',
    );
    expectRefusal(
      commerce.evaluateCheckoutEligibility('NAV-ESSENTIAL', 'TEST', {
        orderable: true,
        commercialOrderability: 'ORDERABLE',
      }),
      'NOT_ORDERABLE',
      'extra forged facts argument',
    );
    const decision = readiness.evaluateSkuReadiness('NAV-ESSENTIAL');
    assert.equal(decision.orderable, false);
    assert.throws(() =>
      readiness.assertNotOrderable({
        ...decision,
        orderable: true,
        commercialOrderability: 'ORDERABLE',
      }),
    );
  });

  both('a5 mutable transaction state is rejected at every layer', () => {
    const record = commerce.createPaymentStateRecord(fx.INTENT, null);
    assert.ok(Object.isFrozen(record));
    assert.throws(() => {
      record.state = 'CAPTURED';
    });
    const advanced = commerce.transitionPayment(record, { kind: 'SESSION_CREATED' });
    assert.ok(advanced.ok && advanced.state !== record, 'the transition mutated the input record');
    assert.equal(record.state, 'CHECKOUT_PENDING');
    assert.ok(Object.isFrozen(advanced.state));
    const store = new commerce.InMemoryCheckoutStore();
    const intent = store.createOrderIntent({
      idempotencyKey: 'MC26-TESTONLY-KEY-A5',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW,
    });
    assert.ok(intent.ok);
    assert.ok(Object.isFrozen(intent.intent));
    assert.throws(() => {
      intent.intent.amount.amountMinor = 1;
    });
    assert.ok(Object.isFrozen(commerce.TEST_TARGETS));
    assert.throws(() => commerce.TEST_TARGETS.push({ targetId: 'MC26-TESTONLY-FORGED' }));
    const invoice = commerce.createInvoicePreview('MC26-TESTONLY-INVOICE-A5', intent.intent.amount);
    assert.ok(Object.isFrozen(invoice));
    assert.throws(() => {
      invoice.state = 'LEGALLY_ISSUED';
    });
    assert.throws(() => {
      invoice.amount.amountMinor = 1;
    }, 'the invoice amount is mutable');
    const granted = commerce.createEntitlementGrant(
      commerce.createTestSubscription('MC26-TESTONLY-SUB-A5', 'MC26-TESTONLY-PLAN-1'),
      {
        basis: 'SYNTHETIC_TEST',
        synthetic: true,
        entitlementId: 'MC26-TESTONLY-ENT-A5',
        scopeType: 'ACCOUNT',
        scopeId: 'MC26-TESTONLY-ACCOUNT-A5',
      },
    );
    assert.ok(granted.ok && Object.isFrozen(granted.subscription.grant));
    assert.throws(() => {
      granted.subscription.grant.basis = 'PURCHASE';
    });
  });

  both('a6 a forged payment confirmation cannot confirm a payment', () => {
    for (const probe of ['MC26-TESTONLY-INTENT-X', null, 42, {}]) {
      expectRefusal(
        commerce.confirmPaymentFromClient(probe),
        'FORGED_PAYMENT_CONFIRMATION',
        'client callback',
      );
    }
    for (const forged of [
      fx.rawEvent('AUTHORIZED'),
      fx.rawEvent('AUTHORIZED', { verified: false }),
      fx.rawEvent('AUTHORIZED', { amountMinor: 1, currency: 'ZZZ' }),
    ]) {
      expectRefusal(
        commerce.transitionPayment(fx.record('SESSION_CREATED'), {
          kind: 'PROVIDER_EVENT',
          event: forged,
        }),
        'FORGED_PAYMENT_CONFIRMATION',
        'caller-built provider event',
      );
      expectRefusal(
        commerce.transitionPayment(fx.record('CHECKOUT_PENDING'), {
          kind: 'PROVIDER_EVENT',
          event: forged,
        }),
        'FORGED_PAYMENT_CONFIRMATION',
        'caller-built event from CHECKOUT_PENDING',
      );
    }
    expectRefusal(
      commerce.transitionPayment(fx.record('CHECKOUT_PENDING'), fx.eventOperation('CAPTURED')),
      'ILLEGAL_PAYMENT_TRANSITION',
      'minted but illegal capture',
    );
    assert.equal(commerce.hasVerifiedProvenance(fx.rawEvent('AUTHORIZED')), false);

    // Defect D-MC26-06: provenance was a Symbol, which is discoverable with
    // Object.getOwnPropertySymbols and copied by spread/assign/create, so one
    // harvested token let a caller forge a CAPTURE at any amount. Provenance is
    // now module-private state, so EVERY copy of a genuine event must be refused.
    const genuine = fx.mint('AUTHORIZED');
    assert.equal(commerce.hasVerifiedProvenance(genuine), true, 'a minted event is accepted');
    assert.equal(
      Object.getOwnPropertySymbols(genuine).length,
      0,
      'a minted event must not leak a provenance symbol',
    );
    const copies = [
      ['JSON round-trip', () => JSON.parse(JSON.stringify(genuine))],
      ['spread copy', () => ({ ...genuine })],
      ['Object.assign copy', () => Object.assign({}, genuine)],
      ['structuredClone', () => structuredClone(genuine)],
      ['Object.create', () => Object.create(genuine)],
    ];
    for (const [label, make] of copies) {
      const forgedCapture = { ...make(), type: 'CAPTURED', amountMinor: 1, currency: 'ZZZ' };
      assert.equal(
        commerce.hasVerifiedProvenance(forgedCapture),
        false,
        `${label} must not carry provenance`,
      );
      expectRefusal(
        commerce.transitionPayment(fx.record('AUTHORIZED'), {
          kind: 'PROVIDER_EVENT',
          event: forgedCapture,
        }),
        'FORGED_PAYMENT_CONFIRMATION',
        `${label} of a genuine event`,
      );
    }
    const store = new commerce.InMemoryCheckoutStore();
    const intent = store.createOrderIntent({
      idempotencyKey: 'MC26-TESTONLY-KEY-A6',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW + 600_000,
    });
    assert.ok(intent.ok);
    const seen = commerce.createWebhookSeen();
    const verifyContext = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
    const value = fx.payload({
      intentId: intent.intent.intentId,
      amountMinor: intent.intent.amount.amountMinor,
      currency: intent.intent.amount.currency,
    });
    assert.equal(commerce.verifyWebhook(fx.signed(value), verifyContext, seen).outcome, 'ACCEPTED');
    const reconciled = commerce.reconcileEvent(value, {
      intent: { intentId: intent.intent.intentId, amount: intent.intent.amount },
      currentState: 'SESSION_CREATED',
    });
    assert.ok(reconciled.ok);
    assert.equal(commerce.hasVerifiedProvenance(reconciled.event), true);
    const base = (state) => ({
      intentId: intent.intent.intentId,
      state,
      expiresAtEpochMs: null,
      transitionCount: 0,
    });
    let state = commerce.transitionPayment(base('SESSION_CREATED'), {
      kind: 'PROVIDER_EVENT',
      event: reconciled.event,
    }).state;
    assert.equal(state.state, 'AUTHORIZED');
    state = commerce.transitionPayment(state, {
      kind: 'PROVIDER_EVENT',
      event: commerce.mintVerifiedEvent(
        fx.rawEvent('CAPTURED', { intentId: intent.intent.intentId }),
      ),
    }).state;
    assert.equal(state.state, 'CAPTURED');
    state = commerce.transitionPayment(state, {
      kind: 'PROVIDER_EVENT',
      event: commerce.mintVerifiedEvent(
        fx.rawEvent('REFUNDED', { intentId: intent.intent.intentId }),
      ),
    }).state;
    assert.equal(state.state, 'REFUNDED');
    expectRefusal(
      commerce.transitionPayment(state, {
        kind: 'PROVIDER_EVENT',
        event: commerce.mintVerifiedEvent(
          fx.rawEvent('REFUNDED', { intentId: intent.intent.intentId }),
        ),
      }),
      'DOUBLE_REFUND_REJECTED',
      'second refund',
    );

    // Audit finding F-MC26-A1, defence in depth: when a state record carries the
    // authoritative amount, the state machine itself refuses a minted event whose
    // amount or currency differs, without relying on reconcileEvent.
    const bound = commerce.createPaymentStateRecord(
      intent.intent.intentId,
      null,
      intent.intent.amount,
    );
    assert.equal(Object.isFrozen(bound.amount), true, 'the bound amount must be frozen');
    const boundSession = commerce.transitionPayment(bound, { kind: 'SESSION_CREATED' });
    assert.ok(boundSession.ok);
    assert.equal(
      Object.isFrozen(boundSession.state.amount),
      true,
      'the bound amount survives a transition, still frozen',
    );
    for (const override of [{ amountMinor: 1 }, { currency: 'ZZZ' }]) {
      const wrong = commerce.transitionPayment(boundSession.state, {
        kind: 'PROVIDER_EVENT',
        event: commerce.mintVerifiedEvent(
          fx.rawEvent('AUTHORIZED', { intentId: intent.intent.intentId, ...override }),
        ),
      });
      assert.equal(
        wrong.ok,
        false,
        `a mismatched event must be refused (${JSON.stringify(override)})`,
      );
      assert.match(wrong.detail, /AMOUNT_MISMATCH|CURRENCY_MISMATCH/u);
    }
  });

  both('a7 a client amount is ignored and malformed money is refused', () => {
    for (const [input, code] of [
      [{ amountMinor: 19.9, currency: 'EUR' }, 'AMOUNT_NOT_INTEGER_MINOR'],
      [{ amountMinor: 0, currency: 'EUR' }, 'AMOUNT_NOT_POSITIVE'],
      [{ amountMinor: -500, currency: 'EUR' }, 'AMOUNT_NOT_POSITIVE'],
      [{ amountMinor: 500 }, 'CURRENCY_REQUIRED'],
      [null, 'AMOUNT_NOT_INTEGER_MINOR'],
    ]) {
      expectRefusal(commerce.parseMoney(input), code, JSON.stringify(input));
    }
    const store = new commerce.InMemoryCheckoutStore();
    const intent = store.createOrderIntent({
      idempotencyKey: 'MC26-TESTONLY-KEY-A7',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW,
      amountMinor: 1,
      currency: 'USD',
      amount: { amountMinor: 1, currency: 'USD' },
    });
    assert.ok(intent.ok);
    assert.equal(intent.intent.amount.amountMinor, 19_900);
    assert.equal(intent.intent.amount.currency, 'EUR');
    assert.equal('amountMinor' in intent.intent, false, 'the client amount reached the intent');
    assert.equal(
      commerce.moneyMatches(intent.intent.amount, { amountMinor: 1, currency: 'EUR' }),
      'AMOUNT_MISMATCH',
    );
    assert.equal(
      commerce.moneyMatches(intent.intent.amount, { amountMinor: 19_900, currency: 'USD' }),
      'CURRENCY_MISMATCH',
    );
  });

  both('a8 a currency mismatch is refused and routed to reconciliation', () => {
    const amount = { amountMinor: 19_900, currency: 'EUR' };
    const result = commerce.reconcileEvent(fx.payload({ currency: 'USD' }), {
      intent: { intentId: fx.INTENT, amount },
      currentState: 'SESSION_CREATED',
    });
    assert.equal(result.ok, false);
    assert.equal(result.routedTo, 'RECONCILIATION_REQUIRED');
    assert.equal(result.code, 'CURRENCY_MISMATCH');
    assert.equal(
      commerce.moneyMatches(amount, { amountMinor: 19_900, currency: 'ZZZ' }),
      'CURRENCY_MISMATCH',
    );
    expectRefusal(
      commerce.transitionPayment(fx.record('SESSION_CREATED'), {
        kind: 'PROVIDER_EVENT',
        event: fx.rawEvent('AUTHORIZED', { currency: 'ZZZ' }),
      }),
      'FORGED_PAYMENT_CONFIRMATION',
      'caller-built mismatched event',
    );
  });

  both('a9 a duplicate checkout submission is refused', () => {
    const store = new commerce.InMemoryCheckoutStore();
    const submission = {
      idempotencyKey: 'MC26-TESTONLY-KEY-A9',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW,
    };
    assert.ok(store.createOrderIntent(submission).ok);
    expectRefusal(
      store.createOrderIntent(submission),
      'DUPLICATE_CHECKOUT_ATTEMPT',
      'same idempotency key',
    );
    assert.equal(store.intentCount, 1, 'the duplicate created a second intent');
    assert.ok(
      store.createOrderIntent({ ...submission, idempotencyKey: 'MC26-TESTONLY-KEY-A9-B' }).ok,
    );
    assert.equal(store.intentCount, 2);
  });

  both('a10 a duplicate webhook is absorbed with a single effect', () => {
    const store = new commerce.InMemoryCheckoutStore();
    const intent = store.createOrderIntent({
      idempotencyKey: 'MC26-TESTONLY-KEY-A10',
      targetId: fx.TARGET,
      context: 'TEST',
      expiresAtEpochMs: fx.NOW + 600_000,
    });
    assert.ok(intent.ok);
    const value = fx.payload({
      intentId: intent.intent.intentId,
      amountMinor: intent.intent.amount.amountMinor,
      currency: intent.intent.amount.currency,
    });
    const webhook = fx.signed(value);
    const seen = commerce.createWebhookSeen();
    const verifyContext = { nowEpochMs: fx.NOW, maxAgeEpochMs: 300_000 };
    const process = (state) => {
      const verified = commerce.verifyWebhook(webhook, verifyContext, seen);
      if (verified.outcome !== 'ACCEPTED') return { state, outcome: verified.outcome };
      const reconciled = commerce.reconcileEvent(value, {
        intent: { intentId: intent.intent.intentId, amount: intent.intent.amount },
        currentState: state.state,
      });
      assert.ok(reconciled.ok);
      return {
        state: commerce.transitionPayment(state, {
          kind: 'PROVIDER_EVENT',
          event: reconciled.event,
        }).state,
        outcome: verified.outcome,
      };
    };
    const first = process({
      intentId: intent.intent.intentId,
      state: 'SESSION_CREATED',
      expiresAtEpochMs: null,
      transitionCount: 0,
    });
    const second = process(first.state);
    assert.equal(first.outcome, 'ACCEPTED');
    assert.equal(second.outcome, 'DUPLICATE_ABSORBED');
    assert.equal(second.state.transitionCount, 1, 'the duplicate produced a second transition');
    assert.equal(second.state.state, 'AUTHORIZED');
    assert.equal(seen.seen.size, 1);
  });
}
