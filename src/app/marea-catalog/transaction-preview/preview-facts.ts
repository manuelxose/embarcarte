/**
 * MC-26 internal transaction preview — derived presentation facts.
 *
 * This module authors NO control. Every state vocabulary, transition and refusal
 * code is read from the transaction domain (`src/app/marea-commerce/`, layers
 * B–G), which in turn reads the MC-25 readiness engine — the only source of
 * orderability. The preview calls those pure functions and renders the results;
 * it cannot grant eligibility, confirm a payment, issue an invoice or activate a
 * subscription.
 *
 * Where the architecture names a state the domain deliberately does not export
 * (the unreachable real subscription states of §7.3), the value is marked as an
 * architecture reference and cites its section.
 *
 * Trust boundary T7: this module is imported only by the internal preview host,
 * never by the production application.
 */
import {
  ACCOUNTING_STATES,
  BILLING_MODES,
  CHECKOUT_FACTS,
  CHECKOUT_REFUSAL_CODES,
  CLIENT_AMOUNT_IGNORED,
  GRANT_BASIS,
  GRANT_STATES,
  INVOICE_FACTS,
  INVOICE_REFUSAL_CODES,
  INVOICE_STATES,
  INVOICE_TRANSITIONS,
  MONEY_FACTS,
  MONEY_REFUSAL_CODES,
  PAYMENT_FACTS,
  PAYMENT_REFUSAL_CODES,
  PAYMENT_STATES,
  PAYMENT_TRANSITIONS,
  PLAN_LIFECYCLE_STATES,
  RECONCILIATION_OUTCOMES,
  RECONCILIATION_REFUSAL_CODES,
  SUBSCRIPTION_FACTS,
  SUBSCRIPTION_REFUSAL_CODES,
  SUBSCRIPTION_STATES,
  SUBSCRIPTION_TRANSITIONS,
  TEST_ADAPTER_FACTS,
  TEST_TARGETS,
  TESTONLY_PREFIX,
  WEBHOOK_FACTS,
  WEBHOOK_OUTCOMES,
  WEBHOOK_REFUSAL_CODES,
  confirmPaymentFromClient,
  createPaymentStateRecord,
  evaluateCheckoutEligibility,
  selectProviderAdapter,
  transitionPayment,
} from '../../marea-commerce/index';
import type { RuntimeContext, VerifiedPaymentEvent } from '../../marea-commerce/index';
import { BUNDLE_ORDER } from '../data/bundle-comparison';
import { editionById, editionIds } from '../governance/governance-facts';
import { READINESS_EVALUATION_VERSION } from '../governance/sku-readiness';

export type PreviewTargetKind = 'EDITION' | 'BUNDLE';

/** One real catalogue target and the refusal the checkout engine returns for it. */
export interface PreviewEligibilityRow {
  readonly targetId: string;
  readonly kind: PreviewTargetKind;
  readonly familyId: string | null;
  readonly eligible: boolean;
  readonly code: string;
  readonly refusalCodes: readonly string[];
}

function refusalCodesOf(result: ReturnType<typeof evaluateCheckoutEligibility>): readonly string[] {
  return result.ok ? [] : result.readinessRefusalCodes;
}

function codeOf(result: ReturnType<typeof evaluateCheckoutEligibility>): string {
  return result.ok ? 'ELIGIBLE' : result.code;
}

function eligibilityRow(targetId: string, kind: PreviewTargetKind): PreviewEligibilityRow {
  // PRODUCTION is the honest context for a real catalogue target: the preview is
  // an internal surface and must never claim a test context for a product id.
  const result = evaluateCheckoutEligibility(targetId, 'PRODUCTION');
  return Object.freeze({
    targetId,
    kind,
    familyId: kind === 'EDITION' ? (editionById(targetId)?.familyId ?? null) : null,
    eligible: result.ok,
    code: codeOf(result),
    refusalCodes: Object.freeze([...refusalCodesOf(result)]),
  });
}

const EDITION_ROWS: readonly PreviewEligibilityRow[] = Object.freeze(
  editionIds().map((id) => eligibilityRow(id, 'EDITION')),
);

/** Every canonical edition and bundle, refused with the engine's own reasons. */
const ALL_ROWS: readonly PreviewEligibilityRow[] = Object.freeze([
  ...EDITION_ROWS,
  ...BUNDLE_ORDER.map((bundleId) => eligibilityRow(bundleId, 'BUNDLE')),
]);

// Fail closed: if a real catalogue target ever evaluated as eligible, the preview
// must refuse to render rather than display a sale that does not exist.
if (ALL_ROWS.some((row) => row.eligible)) {
  throw new Error(
    'MC-26 preview invariant violated: a real catalogue target evaluated as eligible',
  );
}

/** Canonical catalogue targets, in contract order, all refused. */
export const PREVIEW_ELIGIBILITY: readonly PreviewEligibilityRow[] = ALL_ROWS;

/** One synthetic TESTONLY target and how each runtime context treats it. */
export interface PreviewTestTargetRow {
  readonly targetId: string;
  readonly label: string;
  readonly eligibleInTest: boolean;
  readonly productionContextCode: string;
  readonly synthetic: true;
}

function testTargetRow(target: (typeof TEST_TARGETS)[number]): PreviewTestTargetRow {
  const inTest = evaluateCheckoutEligibility(target.targetId, 'TEST');
  const inProduction = evaluateCheckoutEligibility(target.targetId, 'PRODUCTION');
  if (!inTest.ok) {
    throw new Error(`MC-26 preview invariant violated: ${target.targetId} is not eligible in TEST`);
  }
  if (inProduction.ok) {
    throw new Error(
      `MC-26 preview invariant violated: ${target.targetId} is eligible outside a TEST context`,
    );
  }
  return Object.freeze({
    targetId: target.targetId,
    label: target.label,
    eligibleInTest: inTest.ok,
    productionContextCode: inProduction.code,
    synthetic: true,
  });
}

/** The frozen, separate TESTONLY registry. These are fixtures, never products. */
export const PREVIEW_TEST_TARGETS: readonly PreviewTestTargetRow[] = Object.freeze(
  TEST_TARGETS.map(testTargetRow),
);

/** An id outside every registry is refused, not defaulted. */
export const PREVIEW_UNKNOWN_TARGET_CODE: string = (() => {
  const result = evaluateCheckoutEligibility('MC26-NOT-A-REGISTERED-TARGET', 'PRODUCTION');
  return result.ok ? 'ELIGIBLE' : result.code;
})();

/** One adapter selection probe, derived by calling the real factory. */
export interface PreviewAdapterProbe {
  readonly selection: string;
  readonly context: RuntimeContext;
  readonly selected: boolean;
  readonly code: string | null;
  readonly adapterId: string | null;
}

function adapterProbe(selection: string, context: RuntimeContext): PreviewAdapterProbe {
  const result = selectProviderAdapter(selection, context);
  return Object.freeze({
    selection,
    context,
    selected: result.ok,
    code: result.ok ? null : result.code,
    adapterId: result.ok ? result.adapter.id : null,
  });
}

export const PREVIEW_ADAPTER_PROBES: readonly PreviewAdapterProbe[] = Object.freeze([
  adapterProbe('OFFLINE_TEST', 'TEST'),
  adapterProbe('OFFLINE_TEST', 'PRODUCTION'),
  adapterProbe('HOSTED', 'TEST'),
]);

/**
 * The state machine must refuse a caller-built provider event, even one that
 * declares `verified: true`, because only the webhook reconciliation path mints
 * the non-forgeable provenance token. The probe executes that refusal on the
 * real domain function; it never mints an event and never reaches a confirmed
 * state.
 */
export const PREVIEW_FORGED_EVENT_CODE: string = (() => {
  const initial = createPaymentStateRecord('MC26-TESTONLY-INTENT-PROVENANCE-PROBE', null);
  const created = transitionPayment(initial, { kind: 'SESSION_CREATED' });
  if (!created.ok) {
    throw new Error('MC-26 preview invariant violated: SESSION_CREATED was refused');
  }
  const forged: VerifiedPaymentEvent = {
    intentId: initial.intentId,
    transactionId: 'MC26-TESTONLY-TXN-FORGED',
    type: 'AUTHORIZED',
    amountMinor: 1,
    currency: 'EUR',
    verified: true,
  };
  const result = transitionPayment(created.state, { kind: 'PROVIDER_EVENT', event: forged });
  if (result.ok) {
    throw new Error(
      'MC-26 preview invariant violated: a caller-built provider event advanced the payment state',
    );
  }
  return result.code;
})();

/** A client callback or success redirect has no success branch in the domain. */
export const PREVIEW_CLIENT_CONFIRMATION_CODE: string = (() => {
  const result = confirmPaymentFromClient('MC26-TESTONLY-INTENT-PROVENANCE-PROBE');
  if (result.ok) {
    throw new Error(
      'MC-26 preview invariant violated: client confirmation produced a confirmed payment',
    );
  }
  return result.code;
})();

/** One webhook outcome row: the outcome and the codes the verifier can return. */
export interface PreviewWebhookOutcomeRow {
  readonly outcome: string;
  readonly codes: readonly string[];
  readonly kind: 'WEBHOOK' | 'RECONCILIATION';
}

export const PREVIEW_WEBHOOK_OUTCOMES: readonly PreviewWebhookOutcomeRow[] = Object.freeze([
  Object.freeze({ outcome: 'ACCEPTED', codes: Object.freeze([]), kind: 'WEBHOOK' as const }),
  Object.freeze({
    outcome: 'DUPLICATE_ABSORBED',
    codes: Object.freeze(['WEBHOOK_DUPLICATE']),
    kind: 'WEBHOOK' as const,
  }),
  Object.freeze({
    outcome: 'REJECTED',
    codes: Object.freeze([...WEBHOOK_REFUSAL_CODES]),
    kind: 'WEBHOOK' as const,
  }),
  Object.freeze({
    outcome: 'RECONCILIATION_REQUIRED',
    codes: Object.freeze([...RECONCILIATION_REFUSAL_CODES]),
    kind: 'RECONCILIATION' as const,
  }),
]);

/** Verification order, fail-closed: the first failure short-circuits. */
export const PREVIEW_WEBHOOK_ORDER: readonly string[] = Object.freeze([
  'SIGNATURE',
  'TIMESTAMP_FRESHNESS',
  'REPLAY',
  'TRANSACTION_BINDING',
  'STATE_TRANSITION',
]);

/** Invoice state reachability, derived from the transition table. */
export interface PreviewInvoiceStateRow {
  readonly state: string;
  readonly reachable: boolean;
}

export const PREVIEW_INVOICE_STATES: readonly PreviewInvoiceStateRow[] = Object.freeze(
  INVOICE_STATES.map((state) =>
    Object.freeze({
      state,
      reachable:
        state === INVOICE_STATES[0] || INVOICE_TRANSITIONS.some((item) => item.to === state),
    }),
  ),
);

/** Subscription state reachability, derived from the transition table. */
export interface PreviewSubscriptionStateRow {
  readonly state: string;
  readonly reachable: boolean;
}

export const PREVIEW_SUBSCRIPTION_STATES: readonly PreviewSubscriptionStateRow[] = Object.freeze(
  SUBSCRIPTION_STATES.map((state) =>
    Object.freeze({
      state,
      reachable:
        state === SUBSCRIPTION_STATES[0] ||
        SUBSCRIPTION_TRANSITIONS.some((item) => item.to === state),
    }),
  ),
);

/**
 * States the architecture names as unreachable (§7.3) and the domain therefore
 * does not export. They are shown to make the ceiling explicit; no code path
 * can produce them.
 */
export const PREVIEW_UNREACHABLE_REAL_SUBSCRIPTION_STATES: readonly string[] = Object.freeze([
  'REAL_SUBSCRIPTION_ACTIVE',
  'REAL_ENTITLEMENT_GRANTED',
]);

/** Contract counters that must remain at zero (`MC26-SCOPE-CONTRACT.md` §3). */
export const PREVIEW_ZERO_COUNTERS: readonly {
  readonly counterId: string;
  readonly value: 0;
}[] = Object.freeze([
  { counterId: 'REAL_ORDERS_CREATED', value: 0 as const },
  { counterId: 'REAL_PAYMENTS_CAPTURED', value: 0 as const },
  { counterId: 'REAL_INVOICES_ISSUED', value: 0 as const },
  { counterId: 'REAL_SUBSCRIPTIONS_ACTIVATED', value: 0 as const },
]);

/** Source documents the rendered vocabularies come from. */
export const PREVIEW_SOURCES: readonly {
  readonly sourcePath: string;
  readonly roleKey: string;
}[] = Object.freeze([
  {
    sourcePath: 'docs/marea/catalog/MC26-SCOPE-CONTRACT.md',
    roleKey: 'sourceScope',
  },
  {
    sourcePath: 'docs/marea/catalog/MC26-TRANSACTION-ARCHITECTURE.md',
    roleKey: 'sourceArchitecture',
  },
  {
    sourcePath: 'src/app/marea-commerce/index.ts',
    roleKey: 'sourceDomain',
  },
  {
    sourcePath: 'src/app/marea-catalog/governance/sku-readiness.ts',
    roleKey: 'sourceReadiness',
  },
]);

/** Re-exported domain vocabularies, so the template imports one module only. */
export {
  ACCOUNTING_STATES,
  BILLING_MODES,
  CHECKOUT_FACTS,
  CHECKOUT_REFUSAL_CODES,
  CLIENT_AMOUNT_IGNORED,
  GRANT_BASIS,
  GRANT_STATES,
  INVOICE_FACTS,
  INVOICE_REFUSAL_CODES,
  INVOICE_TRANSITIONS,
  MONEY_FACTS,
  MONEY_REFUSAL_CODES,
  PAYMENT_FACTS,
  PAYMENT_REFUSAL_CODES,
  PAYMENT_STATES,
  PAYMENT_TRANSITIONS,
  PLAN_LIFECYCLE_STATES,
  RECONCILIATION_OUTCOMES,
  SUBSCRIPTION_FACTS,
  SUBSCRIPTION_REFUSAL_CODES,
  SUBSCRIPTION_TRANSITIONS,
  TEST_ADAPTER_FACTS,
  TESTONLY_PREFIX,
  WEBHOOK_FACTS,
  WEBHOOK_OUTCOMES,
  READINESS_EVALUATION_VERSION,
};
