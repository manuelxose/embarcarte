/**
 * MC-26 deterministic synthetic fixtures shared by the validator and the
 * adversarial suite. Fixed epoch values only: no clock, no randomness.
 */
export const NOW = 1_800_000_000_000;
export const TARGET = 'MC26-TESTONLY-NAV-PRO';
export const INTENT = 'MC26-TESTONLY-INTENT-VALIDATOR';
export const EVENT_TYPES = ['AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'];
export const TRIGGER = {
  AUTHORIZED: 'PROVIDER_AUTHORIZED',
  CAPTURED: 'PROVIDER_CAPTURED',
  FAILED: 'PROVIDER_FAILED',
  REFUNDED: 'PROVIDER_REFUNDED',
};

/** Build fixtures bound to the imported domain module. */
export function createFixtures(commerce) {
  const payload = (over = {}) => ({
    eventId: 'MC26-TESTONLY-EVT-1',
    timestampEpochMs: NOW - 1_000,
    transactionId: 'MC26-TESTONLY-TX-1',
    intentId: INTENT,
    type: 'AUTHORIZED',
    amountMinor: 19_900,
    currency: 'EUR',
    ...over,
  });
  const signed = (value) => ({
    payload: value,
    signature: commerce.computeWebhookSignature(value),
  });
  const record = (state, over = {}) => ({
    intentId: INTENT,
    state,
    expiresAtEpochMs: null,
    transitionCount: 0,
    ...over,
  });
  const rawEvent = (type, over = {}) => ({
    intentId: INTENT,
    transactionId: 'MC26-TESTONLY-TX-1',
    type,
    amountMinor: 19_900,
    currency: 'EUR',
    verified: true,
    ...over,
  });
  // mintVerifiedEvent is the runtime provenance witness. Fixtures mint only to
  // model the verified reconciliation pipeline; forged paths use rawEvent().
  const mint = (type, over = {}) => commerce.mintVerifiedEvent(rawEvent(type, over));
  const eventOperation = (type, over = {}) => ({ kind: 'PROVIDER_EVENT', event: mint(type, over) });
  return {
    NOW,
    TARGET,
    INTENT,
    EVENT_TYPES,
    TRIGGER,
    payload,
    signed,
    record,
    rawEvent,
    mint,
    eventOperation,
  };
}
