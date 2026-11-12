/**
 * MC-26 payment state machine (layer D).
 *
 * A pure transition table. Illegal transitions are rejected with a named code;
 * state records are immutable (Object.freeze). Only a VERIFIED provider event can
 * advance a state toward capture: a client callback or success redirect is
 * refused (FORGED_PAYMENT_CONFIRMATION).
 *
 * Trust boundary T5: only a verified provider event confirms a payment.
 */

import type { ProviderEventType } from './provider-adapter';
import type { Money } from './money';
import { makeMoney, moneyMatches } from './money';

export const PAYMENT_STATES = [
  'CHECKOUT_PENDING',
  'SESSION_CREATED',
  'AUTHORIZED',
  'CAPTURED',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
  'RECONCILIATION_REQUIRED',
] as const;

export type PaymentState = (typeof PAYMENT_STATES)[number];

export const PAYMENT_TRIGGERS = [
  'CREATE_SESSION',
  'CANCEL',
  'PROVIDER_AUTHORIZED',
  'PROVIDER_FAILED',
  'PROVIDER_CAPTURED',
  'PROVIDER_REFUNDED',
] as const;

export type PaymentTrigger = (typeof PAYMENT_TRIGGERS)[number];

export interface PaymentTransition {
  readonly from: PaymentState;
  readonly to: PaymentState;
  readonly trigger: PaymentTrigger;
}

/** The exact legal transition table (§7.1 of MC26-TRANSACTION-ARCHITECTURE.md). */
export const PAYMENT_TRANSITIONS: readonly PaymentTransition[] = [
  { from: 'CHECKOUT_PENDING', to: 'SESSION_CREATED', trigger: 'CREATE_SESSION' },
  { from: 'CHECKOUT_PENDING', to: 'CANCELLED', trigger: 'CANCEL' },
  { from: 'SESSION_CREATED', to: 'AUTHORIZED', trigger: 'PROVIDER_AUTHORIZED' },
  { from: 'SESSION_CREATED', to: 'FAILED', trigger: 'PROVIDER_FAILED' },
  { from: 'AUTHORIZED', to: 'CAPTURED', trigger: 'PROVIDER_CAPTURED' },
  { from: 'AUTHORIZED', to: 'FAILED', trigger: 'PROVIDER_FAILED' },
  { from: 'AUTHORIZED', to: 'CANCELLED', trigger: 'CANCEL' },
  { from: 'CAPTURED', to: 'REFUNDED', trigger: 'PROVIDER_REFUNDED' },
];

export interface PaymentStateRecord {
  readonly intentId: string;
  readonly state: PaymentState;
  readonly expiresAtEpochMs: number | null;
  readonly transitionCount: number;
  /**
   * The authoritative amount bound to this payment, when known. When present,
   * `transitionPayment` re-checks every provider event against it (audit finding
   * F-MC26-A1, defence in depth). Absent on bare fixture records.
   */
  readonly amount?: Money;
}

export const PAYMENT_REFUSAL_CODES = [
  'UNKNOWN_PAYMENT_STATE',
  'ILLEGAL_PAYMENT_TRANSITION',
  'MUTATION_REJECTED',
  'FORGED_PAYMENT_CONFIRMATION',
  'EXPIRED_CHECKOUT_CONFIRMATION',
  'DOUBLE_REFUND_REJECTED',
] as const;

export type PaymentRefusalCode = (typeof PAYMENT_REFUSAL_CODES)[number];

export interface VerifiedPaymentEvent {
  readonly intentId: string;
  readonly transactionId: string;
  readonly type: ProviderEventType;
  readonly amountMinor: number;
  readonly currency: string;
  /** Set to the literal true ONLY by the webhook reconciliation pipeline. */
  readonly verified: true;
}

/**
 * Non-forgeable provenance (trust boundary T5).
 *
 * `verified: true` is a compile-time literal: a runtime caller can construct an
 * object that claims it. A `Symbol` property is NOT sufficient either — symbols
 * are discoverable with `Object.getOwnPropertySymbols` and are copied by spread,
 * `Object.assign` and `Object.create`, so harvesting one token would let a caller
 * forge a capture at any amount (defect D-MC26-06, found by captain attack).
 *
 * The token is therefore held in module-private closure state and is NEVER placed
 * on the event object. Only objects this module itself created (`Object.create`
 * yields them and `isPrototypeOf` recognises them) are accepted, and the check
 * additionally requires the event to be the exact frozen object minted here.
 */
const mintedEvents = new WeakSet<object>();

type Provenance = never;

/** An event that carries proof it came from the verified reconciliation path. */
export interface ProvenanceVerifiedEvent extends VerifiedPaymentEvent {
  /** Phantom marker only; no runtime property carries the capability. */
  readonly __provenance?: Provenance;
}

/**
 * Mint a provenance-bearing verified event. This is the ONLY way to obtain an
 * event the state machine will accept, and the webhook module calls it after
 * signature, freshness, replay and binding checks have all passed. The returned
 * object is frozen and registered in module-private state; nothing on the object
 * itself proves provenance, so copying it cannot forge it.
 */
export function mintVerifiedEvent(event: VerifiedPaymentEvent): ProvenanceVerifiedEvent {
  const minted = {
    intentId: event.intentId,
    transactionId: event.transactionId,
    type: event.type,
    amountMinor: event.amountMinor,
    currency: event.currency,
    verified: true as const,
  };
  const frozen = Object.freeze(minted);
  mintedEvents.add(frozen);
  return frozen as ProvenanceVerifiedEvent;
}

/**
 * Runtime check: is this the exact object minted by `mintVerifiedEvent`?
 *
 * Identity in the private WeakSet, not a copyable property. A spread, an
 * `Object.assign`, a `structuredClone`, a JSON round-trip or an
 * `Object.create` copy is a different object and is refused, and a caller cannot
 * enumerate or reproduce the capability because it never leaves this module.
 */
export function hasVerifiedProvenance(event: unknown): event is ProvenanceVerifiedEvent {
  return typeof event === 'object' && event !== null && mintedEvents.has(event);
}

export type PaymentOperation =
  | { readonly kind: 'SESSION_CREATED' }
  | { readonly kind: 'CANCEL' }
  | { readonly kind: 'PROVIDER_EVENT'; readonly event: VerifiedPaymentEvent };

export type PaymentTransitionResult =
  | { readonly ok: true; readonly state: PaymentStateRecord }
  | { readonly ok: false; readonly code: PaymentRefusalCode; readonly detail: string };

export function createPaymentStateRecord(
  intentId: string,
  expiresAtEpochMs: number | null,
  amount?: Money,
): PaymentStateRecord {
  const record: PaymentStateRecord = {
    intentId,
    state: 'CHECKOUT_PENDING',
    expiresAtEpochMs,
    transitionCount: 0,
    ...(amount === undefined ? {} : { amount: makeMoney(amount.amountMinor, amount.currency) }),
  };
  return Object.freeze(record);
}

export function isPaymentState(value: unknown): value is PaymentState {
  return typeof value === 'string' && (PAYMENT_STATES as readonly string[]).includes(value);
}

const EVENT_TRIGGER: Readonly<Record<ProviderEventType, PaymentTrigger>> = {
  AUTHORIZED: 'PROVIDER_AUTHORIZED',
  CAPTURED: 'PROVIDER_CAPTURED',
  FAILED: 'PROVIDER_FAILED',
  REFUNDED: 'PROVIDER_REFUNDED',
};

/** Map a provider event type to its transition trigger. */
export function providerEventTrigger(type: ProviderEventType): PaymentTrigger {
  return EVENT_TRIGGER[type];
}

/** Legal triggers available from a state, in contract order. */
export function legalTriggersFromState(state: PaymentState): readonly PaymentTrigger[] {
  return PAYMENT_TRANSITIONS.filter((transition) => transition.from === state).map(
    (transition) => transition.trigger,
  );
}

/** True when a provider event type is a legal next step for the current state. */
export function isLegalEventTransition(state: PaymentState, type: ProviderEventType): boolean {
  return legalTriggersFromState(state).includes(providerEventTrigger(type));
}

function transitionTarget(from: PaymentState, trigger: PaymentTrigger): PaymentState | null {
  const match = PAYMENT_TRANSITIONS.find(
    (transition) => transition.from === from && transition.trigger === trigger,
  );
  return match ? match.to : null;
}

function operationTrigger(operation: PaymentOperation): PaymentTrigger | null {
  switch (operation.kind) {
    case 'SESSION_CREATED':
      return 'CREATE_SESSION';
    case 'CANCEL':
      return 'CANCEL';
    case 'PROVIDER_EVENT':
      return providerEventTrigger(operation.event.type);
    default:
      return null;
  }
}

function isConfirmation(type: ProviderEventType): boolean {
  return type === 'AUTHORIZED' || type === 'CAPTURED';
}

/**
 * Apply one operation to a payment state record. Returns a NEW frozen record on
 * success, or a named refusal. The input record is never mutated.
 */
export function transitionPayment(
  current: PaymentStateRecord,
  operation: PaymentOperation,
  nowEpochMs: number | null = null,
): PaymentTransitionResult {
  if (!isPaymentState(current.state)) {
    return {
      ok: false,
      code: 'UNKNOWN_PAYMENT_STATE',
      detail: 'the record does not hold a known payment state',
    };
  }

  if (operation.kind === 'PROVIDER_EVENT') {
    const { event } = operation;
    // Trust boundary T5, enforced at runtime and not by a type literal: only an
    // event carrying the module-private provenance token may advance state.
    if (!hasVerifiedProvenance(event)) {
      return {
        ok: false,
        code: 'FORGED_PAYMENT_CONFIRMATION',
        detail:
          'the provider event does not carry verified provenance; a caller-built event cannot confirm or change a payment',
      };
    }
    if (event.intentId !== current.intentId) {
      return {
        ok: false,
        code: 'ILLEGAL_PAYMENT_TRANSITION',
        detail: 'the event is bound to a different order intent',
      };
    }
    // Defence in depth (audit finding F-MC26-A1): when the record carries the
    // authoritative amount, re-check the event against it HERE rather than
    // relying solely on reconcileEvent. A record without a bound amount (a bare
    // fixture record) skips this check, so existing callers are unaffected.
    if (current.amount !== undefined) {
      const match = moneyMatches(current.amount, {
        amountMinor: event.amountMinor,
        currency: event.currency,
      });
      if (match !== 'OK') {
        return {
          ok: false,
          code: 'ILLEGAL_PAYMENT_TRANSITION',
          detail: `the provider event amount does not match the intent amount (${match})`,
        };
      }
    }
    if (current.state === 'REFUNDED' && event.type === 'REFUNDED') {
      return {
        ok: false,
        code: 'DOUBLE_REFUND_REJECTED',
        detail: 'a captured payment may be refunded at most once',
      };
    }
    if (
      nowEpochMs !== null &&
      current.expiresAtEpochMs !== null &&
      nowEpochMs > current.expiresAtEpochMs &&
      isConfirmation(event.type)
    ) {
      return {
        ok: false,
        code: 'EXPIRED_CHECKOUT_CONFIRMATION',
        detail: 'the checkout intent has expired',
      };
    }
  }

  const trigger = operationTrigger(operation);
  const to = trigger === null ? null : transitionTarget(current.state, trigger);
  if (to === null) {
    return {
      ok: false,
      code: 'ILLEGAL_PAYMENT_TRANSITION',
      detail: `no legal transition from ${current.state}`,
    };
  }

  const next: PaymentStateRecord = {
    intentId: current.intentId,
    state: to,
    expiresAtEpochMs: current.expiresAtEpochMs,
    transitionCount: current.transitionCount + 1,
    ...(current.amount === undefined ? {} : { amount: current.amount }),
  };
  return { ok: true, state: Object.freeze(next) };
}

/**
 * A client callback or success redirect can never confirm a payment. This
 * function has no success branch (A-04; adversarial case 6).
 */
export function confirmPaymentFromClient(_intentId: unknown): PaymentTransitionResult {
  return {
    ok: false,
    code: 'FORGED_PAYMENT_CONFIRMATION',
    detail:
      'a client callback or success redirect cannot confirm a payment; only a verified provider event can',
  };
}

export const PAYMENT_FACTS = Object.freeze({
  stateCount: PAYMENT_STATES.length,
  transitionCount: PAYMENT_TRANSITIONS.length,
  immutableRecords: true,
  terminalStates: Object.freeze(['REFUNDED'] as const),
  confirmedStates: Object.freeze(['CAPTURED'] as const),
  reconciliationState: 'RECONCILIATION_REQUIRED' as const,
});
