/**
 * MC-26 validator checks MC26-11 … MC26-20 (invoice, accounting, subscription,
 * adapter, source hygiene, production isolation, inherited gates, determinism,
 * harness wiring). Registered by scripts/check-mc26-transactions.mjs.
 */
import assert from 'node:assert/strict';

const sameArray = (actual, expected, label) =>
  assert.deepEqual([...actual], expected, `${label} vocabulary drifted: ${JSON.stringify(actual)}`);

export function defineDomainChecks(context) {
  const {
    check,
    commerce,
    readiness,
    blockersContract,
    readText,
    listTree,
    listBuilt,
    domainSourceProblems,
    productionLeakProblems,
    DOMAIN_ROOT,
    PRODUCTION_ROOTS,
    isProductionSource,
  } = context;

  check(
    'MC26-11',
    'the invoice ceiling is DRAFT and LEGALLY_ISSUED has no inbound transition',
    () => {
      sameArray(commerce.INVOICE_STATES, ['PREVIEW', 'DRAFT', 'LEGALLY_ISSUED'], 'invoice state');
      assert.equal(commerce.INVOICE_TRANSITIONS.length, 1);
      const only = commerce.INVOICE_TRANSITIONS[0];
      assert.equal(`${only.from}→${only.to}`, 'PREVIEW→DRAFT');
      assert.equal(
        commerce.INVOICE_TRANSITIONS.some((entry) => entry.to === 'LEGALLY_ISSUED'),
        false,
      );
      const preview = commerce.createInvoicePreview('MC26-TESTONLY-INVOICE-2', {
        amountMinor: 19_900,
        currency: 'EUR',
      });
      assert.ok(Object.isFrozen(preview));
      assert.equal(preview.legalIdentity, null);
      const draft = commerce.advanceInvoice(preview, 'CREATE_DRAFT');
      assert.ok(draft.ok);
      assert.equal(draft.invoice.state, 'DRAFT');
      assert.ok(Object.isFrozen(draft.invoice));
      for (const trigger of ['CREATE_DRAFT', 'ISSUE', 'LEGALLY_ISSUED']) {
        assert.equal(
          commerce.advanceInvoice(draft.invoice, trigger).code,
          'ILLEGAL_INVOICE_TRANSITION',
          `DRAFT→${trigger} was accepted`,
        );
      }
      assert.equal(
        commerce.attemptLegalIssuance(preview, {
          legalIdentity: null,
          taxConfirmation: true,
          invoiceNumberingAuthority: true,
        }).code,
        'INVOICE_REQUIRES_LEGAL_IDENTITY',
      );
      const forged = { ...preview, legalIdentity: 'SYNTHETIC-SELLER' };
      assert.equal(
        commerce.attemptLegalIssuance(forged, {
          legalIdentity: 'SYNTHETIC-SELLER',
          taxConfirmation: true,
          invoiceNumberingAuthority: true,
        }).code,
        'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
      );
      assert.equal(commerce.INVOICE_FACTS.ceilingState, 'DRAFT');
      assert.equal(commerce.INVOICE_FACTS.legallyIssuedReachable, false);
      return '1 transition PREVIEW→DRAFT; DRAFT terminal; issuance refused without identity and with forged identity; LEGALLY_ISSUED unreachable';
    },
  );

  check(
    'MC26-12',
    'the accounting model is explicit and never reconciles an unposted invoice',
    () => {
      sameArray(
        commerce.ACCOUNTING_STATES,
        ['UNPOSTED', 'POSTED', 'RECONCILED', 'RECONCILIATION_REQUIRED'],
        'accounting state',
      );
      const invoice = commerce.createInvoicePreview('MC26-TESTONLY-INVOICE-3', {
        amountMinor: 9_900,
        currency: 'EUR',
      });
      assert.equal(invoice.accountingState, 'UNPOSTED');
      assert.equal(commerce.reconcileInvoice(invoice, true).code, 'ILLEGAL_INVOICE_TRANSITION');
      const posted = commerce.postInvoice(invoice);
      assert.ok(posted.ok);
      assert.equal(posted.invoice.accountingState, 'POSTED');
      assert.equal(commerce.postInvoice(posted.invoice).code, 'ILLEGAL_INVOICE_TRANSITION');
      assert.equal(
        commerce.reconcileInvoice(posted.invoice, true).invoice.accountingState,
        'RECONCILED',
      );
      assert.equal(
        commerce.reconcileInvoice(posted.invoice, false).invoice.accountingState,
        'RECONCILIATION_REQUIRED',
      );
      assert.equal(
        commerce.reconcileInvoice(commerce.reconcileInvoice(posted.invoice, true).invoice, true)
          .code,
        'ILLEGAL_INVOICE_TRANSITION',
      );
      return 'UNPOSTED→POSTED→RECONCILED|RECONCILIATION_REQUIRED enforced; double post, pre-post reconcile and re-reconcile refused';
    },
  );

  check(
    'MC26-13',
    'the subscription vocabulary reaches at most a SYNTHETIC_TEST entitlement',
    () => {
      sameArray(
        commerce.PLAN_LIFECYCLE_STATES,
        ['DEFINED_NOT_ACTIVE', 'SUSPENDED', 'RETIRED'],
        'plan lifecycle',
      );
      sameArray(commerce.BILLING_MODES, ['DEFINED_NOT_ACTIVE', 'CONTRACT_ONLY'], 'billing mode');
      sameArray(commerce.GRANT_STATES, ['DRAFT', 'ACTIVE', 'EXPIRED', 'REVOKED'], 'grant state');
      sameArray(
        commerce.GRANT_BASIS,
        ['SYNTHETIC_TEST', 'CONTRACT', 'PURCHASE', 'MIGRATION'],
        'grant basis',
      );
      sameArray(
        commerce.SUBSCRIPTION_STATES,
        [
          'TEST_SUBSCRIPTION_DEFINED',
          'TEST_ENTITLEMENT_GRANTED',
          'TEST_ENTITLEMENT_EXPIRED',
          'TEST_ENTITLEMENT_REVOKED',
        ],
        'subscription state',
      );
      assert.equal(
        commerce.SUBSCRIPTION_STATES.some((state) => state.startsWith('REAL_')),
        false,
      );
      assert.equal(commerce.SUBSCRIPTION_TRANSITIONS.length, 3);
      assert.equal(
        commerce.SUBSCRIPTION_TRANSITIONS.some((entry) => entry.to.startsWith('REAL_')),
        false,
      );
      const defined = commerce.createTestSubscription(
        'MC26-TESTONLY-SUB-2',
        'MC26-TESTONLY-PLAN-1',
      );
      assert.ok(Object.isFrozen(defined));
      assert.equal(defined.realSubscription, false);
      assert.equal(defined.synthetic, true);
      const granted = commerce.createEntitlementGrant(defined, {
        basis: 'SYNTHETIC_TEST',
        synthetic: true,
        entitlementId: 'MC26-TESTONLY-ENT-2',
        scopeType: 'ACCOUNT',
        scopeId: 'MC26-TESTONLY-ACCOUNT-1',
      });
      assert.ok(granted.ok);
      assert.equal(granted.subscription.state, 'TEST_ENTITLEMENT_GRANTED');
      assert.equal(granted.subscription.grant.synthetic, true);
      assert.equal(granted.subscription.grant.basis, 'SYNTHETIC_TEST');
      assert.equal(
        commerce.transitionSubscription(defined, 'ACTIVATE_REAL').code,
        'ILLEGAL_SUBSCRIPTION_TRANSITION',
      );
      assert.equal(commerce.SUBSCRIPTION_FACTS.billingImplemented, false);
      assert.equal(commerce.SUBSCRIPTION_FACTS.checkoutAuthorized, false);
      return '4 vocabularies exact; no REAL_* state/transition; test grant SYNTHETIC_TEST/synthetic=1; 3 transitions; billing/checkout false';
    },
  );

  check('MC26-14', 'real entitlement grants and real subscription activation are refused', () => {
    const defined = commerce.createTestSubscription('MC26-TESTONLY-SUB-3', 'MC26-TESTONLY-PLAN-1');
    for (const request of [
      { basis: 'PURCHASE', synthetic: false },
      { basis: 'CONTRACT', synthetic: true },
      { basis: 'MIGRATION', synthetic: false },
      { basis: 'SYNTHETIC_TEST', synthetic: false },
    ]) {
      const result = commerce.createEntitlementGrant(defined, {
        ...request,
        entitlementId: 'X',
        scopeType: 'ACCOUNT',
        scopeId: 'Y',
      });
      assert.equal(result.ok, false, `${request.basis}/${request.synthetic} was granted`);
      assert.equal(result.code, 'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED');
    }
    const real = commerce.createEntitlementGrant(
      { ...defined, synthetic: false },
      {
        basis: 'PURCHASE',
        synthetic: true,
        entitlementId: 'X',
        scopeType: 'ACCOUNT',
        scopeId: 'Y',
      },
    );
    assert.equal(real.ok, false);
    assert.equal(real.code, 'REAL_ENTITLEMENT_GRANT_PROHIBITED');
    for (const activationContext of [
      { billingImplemented: false, checkoutAuthorized: false, planActive: false },
      { billingImplemented: true, checkoutAuthorized: true, planActive: true },
    ]) {
      const activation = commerce.attemptRealSubscriptionActivation(defined, activationContext);
      assert.equal(activation.ok, false);
      assert.equal(activation.code, 'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED');
    }
    return '4 non-synthetic/real grant requests + 1 forged grant refused; activation refused with every flag open and closed';
  });

  check(
    'MC26-15',
    'the test adapter is unselectable in production and makes zero network calls',
    () => {
      const production = commerce.selectProviderAdapter('OFFLINE_TEST', 'PRODUCTION');
      assert.equal(production.ok, false);
      assert.equal(production.code, 'TEST_ADAPTER_IN_PRODUCTION_CONTEXT');
      for (const selection of ['HOSTED', 'live', null, undefined, 42, {}]) {
        for (const runtime of ['TEST', 'PRODUCTION']) {
          const result = commerce.selectProviderAdapter(selection, runtime);
          assert.equal(result.ok, false, `${String(selection)}/${runtime} selected an adapter`);
          assert.equal(result.code, 'LIVE_PROVIDER_NOT_CONFIGURED');
        }
      }
      const selected = commerce.selectProviderAdapter('OFFLINE_TEST', 'TEST');
      assert.ok(selected.ok);
      assert.equal(selected.adapter.isTestAdapter, true);
      assert.equal(selected.adapter.networkCapable, false);
      const request = {
        intentId: 'MC26-TESTONLY-INTENT-ADAPTER',
        amount: { amountMinor: 19_900, currency: 'EUR' },
      };
      const first = selected.adapter.createHostedSession(request);
      const second = selected.adapter.createHostedSession(request);
      assert.ok(first.ok && second.ok);
      assert.equal(first.session.sessionId, second.session.sessionId);
      assert.equal(first.session.tokenized, true);
      assert.equal(first.session.synthetic, true);
      assert.equal(commerce.TEST_ADAPTER_FACTS.networkCallsMade, 0);
      assert.equal(commerce.TEST_ADAPTER_FACTS.selectableInProduction, false);
      assert.equal(commerce.TEST_ADAPTER_FACTS.adapterId, selected.adapter.id);
      return 'OFFLINE_TEST refused in PRODUCTION; HOSTED/unknown refused in every context; deterministic tokenized session; 0 network calls';
    },
  );

  check(
    'MC26-16',
    'the transaction domain has no network, clock, randomness, secret or card-data primitive',
    () => {
      const files = listTree(DOMAIN_ROOT);
      assert.equal(files.length, 10, `expected 10 domain modules, found ${files.length}`);
      const findings = files.flatMap((path) => {
        const source = readText(path);
        assert.doesNotMatch(
          source,
          /(?:@ts-ignore|@ts-expect-error|@ts-nocheck|\bas any\b|:\s*any\b|<any>)/u,
          `${path} uses a type escape hatch or any`,
        );
        return domainSourceProblems(path, source);
      });
      assert.deepEqual(findings, []);
      const planted = domainSourceProblems(
        'planted.ts',
        "const r = fetch('https://provider.example'); const cvv: string = '123'; process.env.KEY; Math.random();",
      );
      assert.ok(planted.length >= 3, 'the domain scanner does not detect planted violations');
      return `${files.length} modules clean; no fetch/HTTP module/HttpClient/clock/random/crypto/process.env/secret/card field; planted control detected ${planted.length} violations`;
    },
  );

  check(
    'MC26-17',
    'no production source imports the transaction domain or carries a TESTONLY identifier',
    () => {
      const files = PRODUCTION_ROOTS.flatMap((relative) => listTree(relative)).filter(
        isProductionSource,
      );
      assert.ok(files.length > 50, `the production scan is too small (${files.length} files)`);
      const findings = files.flatMap((path) => productionLeakProblems(path, readText(path)));
      assert.deepEqual(findings, []);
      // A built bundle is the strongest evidence available; when no build exists the
      // source import-graph check above applies and the absence is reported, not
      // silently treated as a clean bundle.
      const built = listBuilt();
      assert.deepEqual(
        built.flatMap((path) => productionLeakProblems(path, readText(path))),
        [],
        'a production build carries MC-26 payment test symbols',
      );
      const planted = [
        'import { evaluateCheckoutEligibility } from "../marea-commerce/checkout-eligibility";',
        "const target = 'MC26-TESTONLY-NAV-PRO'; const pay = confirmPaymentFromClient('x');",
      ].flatMap((line) => productionLeakProblems('planted.ts', line));
      assert.ok(planted.length >= 3, 'the production leak scanner does not detect a planted leak');
      for (const path of listTree(DOMAIN_ROOT)) {
        assert.doesNotMatch(
          readText(path),
          /(?:@Component|@Injectable|RouterModule|routes\s*:)/u,
          `${path} declares an Angular surface or route`,
        );
      }
      return `${files.length} production sources clean; planted import + TESTONLY id + payment-test symbol detected; ${built.length === 0 ? 'no production build present (source check applies)' : `${built.length} built files carry 0 MC-26 payment-test symbols`}; 0 Angular/route declarations in the domain`;
    },
  );

  check('MC26-18', 'external gates stay open and MC-25 readiness stays at zero orderable', () => {
    assert.equal(readiness.READINESS_FACTS.orderableEditions, 0);
    assert.equal(readiness.READINESS_FACTS.orderableBundles, 0);
    assert.ok(
      readiness
        .readinessMatrix()
        .every((decision) => decision.commercialOrderability === 'NOT_ORDERABLE'),
    );
    assert.equal(blockersContract.externalEvidence.priceApproved, 'NONE');
    assert.equal(blockersContract.externalEvidence.testedCompatibilityRows, 0);
    assert.equal(blockersContract.externalEvidence.publicationAuthorized, false);
    const scope = readText('docs/marea/catalog/MC26-SCOPE-CONTRACT.md');
    for (const gate of [
      'TRADEMARK_LEGAL_CLEARANCE = NOT_GRANTED',
      'MAREA_PUBLIC_USE = NO_GO',
      'SOURCE_IP_CLEARANCE = NOT_CLEARED',
      'LICENSING_RIGHTS_GRANTED = false',
      'PRICE_APPROVED = NONE',
      'COMMERCIAL_AVAILABILITY = NOT_FOR_SALE',
      'PUBLICATION_AUTHORIZED = false',
      'INDEXATION_AUTHORIZED = false',
      'PRODUCTION_DEPLOYMENT = NOT_AUTHORIZED',
      'GATE-PRIVACY-DPA-DPIA = BLOCKED',
      'GATE-PAYMENTS = BLOCKED',
      'PILOT_SAFETY_GATE = BLOCKED',
    ]) {
      assert.ok(scope.includes(gate), `external gate drifted or disappeared: ${gate}`);
    }
    return '0 orderable editions/bundles; price NONE, 0 compatibility rows, publication false; 12 external gates intact in the scope contract';
  });

  check(
    'MC26-19',
    'the same synthetic pipeline is deterministic (no clock, randomness or network)',
    () => {
      const run = () => {
        const store = new commerce.InMemoryCheckoutStore();
        const intent = store.createOrderIntent({
          idempotencyKey: 'MC26-TESTONLY-KEY-DET',
          targetId: 'MC26-TESTONLY-NAV-PRO',
          context: 'TEST',
          expiresAtEpochMs: 1_900_000_000_000,
        });
        const adapter = commerce.selectProviderAdapter('OFFLINE_TEST', 'TEST').adapter;
        const session = adapter.createHostedSession({
          intentId: intent.intent.intentId,
          amount: intent.intent.amount,
        });
        const value = {
          eventId: 'MC26-TESTONLY-EVT-DET',
          timestampEpochMs: 1_899_999_999_000,
          transactionId: 'MC26-TESTONLY-TX-DET',
          intentId: intent.intent.intentId,
          type: 'AUTHORIZED',
          amountMinor: intent.intent.amount.amountMinor,
          currency: intent.intent.amount.currency,
        };
        const signature = commerce.computeWebhookSignature(value);
        const reconciled = commerce.reconcileEvent(value, {
          intent: { intentId: intent.intent.intentId, amount: intent.intent.amount },
          currentState: 'SESSION_CREATED',
        });
        const record = commerce.transitionPayment(
          {
            intentId: intent.intent.intentId,
            state: 'SESSION_CREATED',
            expiresAtEpochMs: null,
            transitionCount: 0,
          },
          { kind: 'PROVIDER_EVENT', event: reconciled.event },
        );
        return JSON.stringify({
          intent: intent.intent.intentId,
          session: session.session.sessionId,
          signature,
          state: record.state.state,
        });
      };
      const first = run();
      assert.equal(first, run(), 'two identical runs diverged');
      assert.match(JSON.parse(first).intent, /^MC26-TESTONLY-INTENT-[0-9a-f]{8}$/u);
      return `two runs identical: ${first}`;
    },
  );

  check('MC26-20', 'the validator, the adversarial suite and the confined runner are wired', () => {
    const scripts = JSON.parse(readText('package.json')).scripts ?? {};
    for (const name of ['test:mc26', 'test:mc26:unit']) {
      assert.equal(typeof scripts[name], 'string', `package script ${name} is missing`);
      assert.ok(
        scripts[name].includes('check-mc26-transactions'),
        `package script ${name} does not run the MC-26 stage`,
      );
    }
    assert.equal(
      scripts['test:mc26:confined'],
      'node scripts/test.mjs',
      'test:mc26:confined is not the confined runner entry point',
    );
    const runner = readText('scripts/test.mjs');
    assert.ok(
      runner.includes('scripts/check-mc26-transactions.mjs'),
      'the runner does not import the MC-26 validator',
    );
    assert.ok(
      runner.includes('scripts/check-mc26-transactions.test.mjs'),
      'the runner does not import the MC-26 suite',
    );
    const testSource = readText('scripts/check-mc26-transactions.test.mjs');
    assert.match(testSource, /export async function runConfined\(\)/u);
    assert.match(testSource, /defineCoreCases\(both, context\)/u);
    assert.match(testSource, /defineDomainCases\(both, context\)/u);
    const suite = [
      'scripts/check-mc26-transactions.test.mjs',
      'scripts/mc26-transaction-adversarial-core.mjs',
      'scripts/mc26-transaction-adversarial-domain.mjs',
    ]
      .map(readText)
      .join('\n');
    for (let index = 1; index <= 20; index += 1)
      assert.ok(suite.includes(`both('a${index} `), `adversarial case a${index} is not registered`);
    assert.match(
      readText('scripts/check-mc26-transactions.mjs'),
      /export function runConfined\(\)/u,
    );
    return '3 package scripts wired; runner imports both MC-26 stages; suite exports runConfined() and registers a1…a20';
  });
}
