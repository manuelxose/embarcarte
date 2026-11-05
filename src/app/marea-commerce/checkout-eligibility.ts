/**
 * MC-26 checkout eligibility engine (layer B) and order intents.
 *
 * Consumes `evaluateSkuReadiness` — the ONLY orderability source (MC-25) — plus a
 * separate frozen TESTONLY registry. The engine is pure and fail-closed:
 *
 *  - a non-prefixed (real catalogue) target is always refused: today every
 *    canonical edition and bundle is NOT_ORDERABLE, and even a hypothetical
 *    ORDERABLE readiness result does not authorise a real order in MC-26;
 *  - an `MC26-TESTONLY-` target is eligible ONLY in a TEST runtime context and
 *    yields a synthetic order intent (never a real order);
 *  - the production path never sets context === 'TEST'.
 *
 * Trust boundary T1 (readiness is the only orderability source) and T2
 * (catalogue vs test namespace).
 */

import {
  evaluateBundleReadiness,
  evaluateSkuReadiness,
} from '../marea-catalog/governance/sku-readiness';
import type { Money } from './money';
import { fnv1aHex } from './digest';

export type RuntimeContext = 'TEST' | 'PRODUCTION';

export const TESTONLY_PREFIX = 'MC26-TESTONLY-' as const;

export interface TestTarget {
  readonly targetId: string;
  readonly label: string;
  readonly amountMinor: number;
  readonly currency: string;
  /** A synthetic target is never commercially orderable. */
  readonly orderable: false;
}

const NAV_PRO_TEST_TARGET: TestTarget = {
  targetId: 'MC26-TESTONLY-NAV-PRO',
  label: 'SYNTHETIC / TESTONLY NAV Pro',
  amountMinor: 19900,
  currency: 'EUR',
  orderable: false,
};

const WATCH_TEST_TARGET: TestTarget = {
  targetId: 'MC26-TESTONLY-WATCH-MONTHLY',
  label: 'SYNTHETIC / TESTONLY WATCH monthly',
  amountMinor: 990,
  currency: 'EUR',
  orderable: false,
};

/** Frozen, separate test fixture registry. Never derived from catalogue ids. */
export const TEST_TARGETS: readonly TestTarget[] = Object.freeze([
  Object.freeze(NAV_PRO_TEST_TARGET),
  Object.freeze(WATCH_TEST_TARGET),
]);

export const CHECKOUT_REFUSAL_CODES = [
  'NOT_ORDERABLE',
  'UNKNOWN_TARGET',
  'TEST_TARGET_IN_PRODUCTION_CONTEXT',
  'DUPLICATE_CHECKOUT_ATTEMPT',
] as const;

export type CheckoutRefusalCode = (typeof CHECKOUT_REFUSAL_CODES)[number];

export type CheckoutEligibilityResult =
  | { readonly ok: true; readonly target: TestTarget }
  | {
      readonly ok: false;
      readonly code: CheckoutRefusalCode;
      readonly detail: string;
      readonly readinessRefusalCodes: readonly string[];
    };

function refusal(
  code: CheckoutRefusalCode,
  detail: string,
  readinessRefusalCodes: readonly string[] = [],
): CheckoutEligibilityResult {
  const result: CheckoutEligibilityResult = {
    ok: false,
    code,
    detail,
    readinessRefusalCodes: Object.freeze(readinessRefusalCodes.slice()),
  };
  return result;
}

function resolveTestTarget(targetId: string): TestTarget | null {
  return TEST_TARGETS.find((target) => target.targetId === targetId) ?? null;
}

/**
 * Decide whether a target may proceed to a (synthetic) order intent.
 *
 * Total and fail-closed: malformed input is refused, never thrown.
 */
export function evaluateCheckoutEligibility(
  targetId: unknown,
  context: RuntimeContext,
): CheckoutEligibilityResult {
  if (typeof targetId === 'string' && targetId.startsWith(TESTONLY_PREFIX)) {
    if (context !== 'TEST') {
      return refusal(
        'TEST_TARGET_IN_PRODUCTION_CONTEXT',
        'a TESTONLY target cannot be checked out outside a TEST context',
      );
    }
    const target = resolveTestTarget(targetId);
    if (!target) {
      return refusal(
        'UNKNOWN_TARGET',
        `test target ${targetId} does not resolve in the frozen TESTONLY registry`,
      );
    }
    return { ok: true, target };
  }

  const editionDecision = evaluateSkuReadiness(targetId);
  const isKnownEdition = editionDecision.subject.identityKind !== 'UNKNOWN_IDENTITY';
  if (isKnownEdition) {
    return refusal(
      'NOT_ORDERABLE',
      'the target is not orderable',
      editionDecision.refusalReasons.map((reason) => reason.code),
    );
  }

  const bundleDecision = evaluateBundleReadiness(targetId);
  const isKnownBundle = !bundleDecision.refusalReasons.some(
    (reason) => reason.code === 'UNKNOWN_BUNDLE',
  );
  if (isKnownBundle) {
    return refusal(
      'NOT_ORDERABLE',
      'the bundle is not orderable',
      bundleDecision.refusalReasons.map((reason) => reason.code),
    );
  }

  return refusal('UNKNOWN_TARGET', 'the target does not resolve to a canonical edition or bundle');
}

export interface OrderIntent {
  readonly intentId: string;
  readonly targetId: string;
  readonly amount: Money;
  readonly context: RuntimeContext;
  readonly expiresAtEpochMs: number;
  /** An MC-26 order intent is never a real order. */
  readonly realOrder: false;
  readonly synthetic: true;
}

export interface CheckoutSubmission {
  readonly idempotencyKey: string;
  readonly targetId: string;
  readonly context: RuntimeContext;
  readonly expiresAtEpochMs: number;
}

export type CreateOrderIntentResult =
  | { readonly ok: true; readonly intent: OrderIntent }
  | { readonly ok: false; readonly code: CheckoutRefusalCode; readonly detail: string };

/**
 * In-memory, test-only store for order intents (layer H). It remembers
 * idempotency keys so a duplicate submission is refused (A-06). It never
 * persists: this is the confined test store, not a durable database.
 */
export class InMemoryCheckoutStore {
  private readonly intentsById = new Map<string, OrderIntent>();
  private readonly idempotencyKeys = new Set<string>();

  /** Number of order intents held. Every intent is synthetic (realOrder=false). */
  get intentCount(): number {
    return this.intentsById.size;
  }

  createOrderIntent(submission: CheckoutSubmission): CreateOrderIntentResult {
    if (this.idempotencyKeys.has(submission.idempotencyKey)) {
      return {
        ok: false,
        code: 'DUPLICATE_CHECKOUT_ATTEMPT',
        detail: 'the idempotency key has already been used',
      };
    }
    const eligibility = evaluateCheckoutEligibility(submission.targetId, submission.context);
    if (!eligibility.ok) {
      return { ok: false, code: eligibility.code, detail: eligibility.detail };
    }
    const intent: OrderIntent = {
      intentId: `${TESTONLY_PREFIX}INTENT-${fnv1aHex(submission.idempotencyKey)}`,
      targetId: eligibility.target.targetId,
      amount: {
        amountMinor: eligibility.target.amountMinor,
        currency: eligibility.target.currency,
      },
      context: submission.context,
      expiresAtEpochMs: submission.expiresAtEpochMs,
      realOrder: false,
      synthetic: true,
    };
    const frozenIntent: OrderIntent = Object.freeze(intent);
    this.idempotencyKeys.add(submission.idempotencyKey);
    this.intentsById.set(frozenIntent.intentId, frozenIntent);
    return { ok: true, intent: frozenIntent };
  }

  intentById(intentId: string): OrderIntent | null {
    return this.intentsById.get(intentId) ?? null;
  }
}

export const CHECKOUT_FACTS = Object.freeze({
  testTargetCount: TEST_TARGETS.length,
  refusalCodes: CHECKOUT_REFUSAL_CODES,
  realOrdersCreatable: false,
});
