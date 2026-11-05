/**
 * MC-26 webhook verification and reconciliation routing (layer G).
 *
 * Signature (deterministic synthetic key, NOT cryptographic), timestamp
 * freshness, replay detection and idempotent duplicate absorption. A verified
 * event is then reconciled against the order intent: unknown-transaction,
 * out-of-order, amount-mismatch and currency-mismatch events route to
 * RECONCILIATION_REQUIRED, never to a confirmed state (A-08).
 *
 * The signature digest is a deterministic non-cryptographic FNV-1a over the
 * canonical payload and a SYNTHETIC test key. It is NOT a security primitive and
 * is NOT a secret: a real integration would use a provider HMAC secret, which
 * MC-26 does not have.
 */

import type { ProviderEventType } from './provider-adapter';
import type { PaymentState, VerifiedPaymentEvent } from './payment-state-machine';
import { isLegalEventTransition, mintVerifiedEvent } from './payment-state-machine';
import { fnv1aHex } from './digest';
import type { Money } from './money';

/** Synthetic, deterministic test key. NOT a secret and NOT cryptographic. */
export const WEBHOOK_TEST_SIGNING_KEY = 'MC26-TESTONLY-WEBHOOK-KEY-NOT-A-SECRET';

export interface WebhookPayload {
  readonly eventId: string;
  readonly timestampEpochMs: number;
  readonly transactionId: string;
  readonly intentId: string;
  readonly type: ProviderEventType;
  readonly amountMinor: number;
  readonly currency: string;
}

export interface SignedWebhook {
  readonly payload: WebhookPayload;
  readonly signature: string;
}

export function canonicalWebhookText(payload: WebhookPayload): string {
  return [
    payload.eventId,
    payload.timestampEpochMs,
    payload.transactionId,
    payload.intentId,
    payload.type,
    payload.amountMinor,
    payload.currency,
  ].join('|');
}

export function computeWebhookSignature(payload: WebhookPayload): string {
  return fnv1aHex(`${WEBHOOK_TEST_SIGNING_KEY}|${canonicalWebhookText(payload)}`);
}

export const WEBHOOK_OUTCOMES = ['ACCEPTED', 'REJECTED', 'DUPLICATE_ABSORBED'] as const;

export type WebhookOutcome = (typeof WEBHOOK_OUTCOMES)[number];

export const WEBHOOK_REFUSAL_CODES = [
  'WEBHOOK_SIGNATURE_MISSING',
  'WEBHOOK_SIGNATURE_INVALID',
  'WEBHOOK_TIMESTAMP_EXPIRED',
  'WEBHOOK_REPLAY',
] as const;

export type WebhookRefusalCode = (typeof WEBHOOK_REFUSAL_CODES)[number];

export interface WebhookVerificationResult {
  readonly outcome: WebhookOutcome;
  readonly code: WebhookRefusalCode | 'WEBHOOK_DUPLICATE' | null;
  readonly detail: string;
}

export interface WebhookVerificationContext {
  readonly nowEpochMs: number;
  readonly maxAgeEpochMs: number;
  /**
   * Allowed clock skew for events dated slightly in the future. A timestamp
   * beyond `nowEpochMs + maxFutureSkewEpochMs` is refused as expired: without
   * this bound a far-future event would never age out of the freshness window.
   */
  readonly maxFutureSkewEpochMs?: number;
}

/** Default future-dated tolerance (5 minutes) when the caller omits it. */
export const DEFAULT_MAX_FUTURE_SKEW_EPOCH_MS = 300_000;

/** In-memory, test-only registry of seen webhook events (eventId -> canonical). */
export interface InMemoryWebhookSeen {
  readonly seen: Map<string, string>;
}

export function createWebhookSeen(): InMemoryWebhookSeen {
  return { seen: new Map<string, string>() };
}

/**
 * Verify a signed webhook event. Fail-closed order: signature presence, signature
 * validity, timestamp freshness, then replay/dedupe.
 */
export function verifyWebhook(
  signed: SignedWebhook,
  context: WebhookVerificationContext,
  seen: InMemoryWebhookSeen,
): WebhookVerificationResult {
  const { payload, signature } = signed;
  const canonical = canonicalWebhookText(payload);

  if (typeof signature !== 'string' || signature.length === 0) {
    return {
      outcome: 'REJECTED',
      code: 'WEBHOOK_SIGNATURE_MISSING',
      detail: 'the webhook signature is missing',
    };
  }
  if (computeWebhookSignature(payload) !== signature) {
    return {
      outcome: 'REJECTED',
      code: 'WEBHOOK_SIGNATURE_INVALID',
      detail: 'the webhook signature does not match the payload',
    };
  }
  const maxFutureSkew =
    context.maxFutureSkewEpochMs === undefined
      ? DEFAULT_MAX_FUTURE_SKEW_EPOCH_MS
      : context.maxFutureSkewEpochMs;
  if (payload.timestampEpochMs - context.nowEpochMs > maxFutureSkew) {
    return {
      outcome: 'REJECTED',
      code: 'WEBHOOK_TIMESTAMP_EXPIRED',
      detail: 'the webhook timestamp is implausibly far in the future',
    };
  }
  if (context.nowEpochMs - payload.timestampEpochMs > context.maxAgeEpochMs) {
    return {
      outcome: 'REJECTED',
      code: 'WEBHOOK_TIMESTAMP_EXPIRED',
      detail: 'the webhook timestamp is outside the freshness window',
    };
  }
  if (seen.seen.has(payload.eventId)) {
    const prior = seen.seen.get(payload.eventId);
    if (prior === canonical) {
      return {
        outcome: 'DUPLICATE_ABSORBED',
        code: 'WEBHOOK_DUPLICATE',
        detail: 'the event was already applied; no second effect',
      };
    }
    return {
      outcome: 'REJECTED',
      code: 'WEBHOOK_REPLAY',
      detail: 'the event id was already seen with different content',
    };
  }
  seen.seen.set(payload.eventId, canonical);
  return { outcome: 'ACCEPTED', code: null, detail: 'the webhook event is accepted' };
}

export const RECONCILIATION_OUTCOMES = ['OK', 'RECONCILIATION_REQUIRED'] as const;

export const RECONCILIATION_REFUSAL_CODES = [
  'WEBHOOK_UNKNOWN_TRANSACTION',
  'WEBHOOK_OUT_OF_ORDER',
  'AMOUNT_MISMATCH',
  'CURRENCY_MISMATCH',
] as const;

export type ReconciliationRefusalCode = (typeof RECONCILIATION_REFUSAL_CODES)[number];

export interface ReconciliationContext {
  /** The order intent this event is bound to, or null when unknown. */
  readonly intent: { readonly amount: Money; readonly intentId: string } | null;
  /** Current payment state of the intent, or null when unknown. */
  readonly currentState: PaymentState | null;
}

export type ReconciliationResult =
  | { readonly ok: true; readonly event: VerifiedPaymentEvent }
  | {
      readonly ok: false;
      readonly routedTo: 'RECONCILIATION_REQUIRED';
      readonly code: ReconciliationRefusalCode;
      readonly detail: string;
    };

/**
 * Bind a verified webhook event to an order intent. Any mismatch routes to
 * RECONCILIATION_REQUIRED; only a matched, in-order event becomes a verified
 * payment event for the state machine.
 */
export function reconcileEvent(
  payload: WebhookPayload,
  context: ReconciliationContext,
): ReconciliationResult {
  if (context.intent === null) {
    return {
      ok: false,
      routedTo: 'RECONCILIATION_REQUIRED',
      code: 'WEBHOOK_UNKNOWN_TRANSACTION',
      detail: 'the event references an unknown order intent',
    };
  }
  if (context.intent.intentId !== payload.intentId) {
    return {
      ok: false,
      routedTo: 'RECONCILIATION_REQUIRED',
      code: 'WEBHOOK_UNKNOWN_TRANSACTION',
      detail: 'the event intent does not match the bound intent',
    };
  }
  if (context.intent.amount.currency !== payload.currency) {
    return {
      ok: false,
      routedTo: 'RECONCILIATION_REQUIRED',
      code: 'CURRENCY_MISMATCH',
      detail: 'the event currency does not match the intent currency',
    };
  }
  if (context.intent.amount.amountMinor !== payload.amountMinor) {
    return {
      ok: false,
      routedTo: 'RECONCILIATION_REQUIRED',
      code: 'AMOUNT_MISMATCH',
      detail: 'the event amount does not match the intent amount',
    };
  }
  if (context.currentState === null || !isLegalEventTransition(context.currentState, payload.type)) {
    return {
      ok: false,
      routedTo: 'RECONCILIATION_REQUIRED',
      code: 'WEBHOOK_OUT_OF_ORDER',
      detail: 'the event is out of order for the current payment state',
    };
  }

  const event: VerifiedPaymentEvent = mintVerifiedEvent({
    intentId: payload.intentId,
    transactionId: payload.transactionId,
    type: payload.type,
    amountMinor: payload.amountMinor,
    currency: payload.currency,
    verified: true,
  });
  return { ok: true, event };
}

export const WEBHOOK_FACTS = Object.freeze({
  signatureAlgorithm: 'FNV1A_TEST_ONLY_NON_CRYPTOGRAPHIC' as const,
  signingKeyIsSecret: false,
  outcomes: WEBHOOK_OUTCOMES,
  reconciliationOutcome: 'RECONCILIATION_REQUIRED' as const,
});
