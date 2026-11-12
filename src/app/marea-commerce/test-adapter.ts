/**
 * MC-26 deterministic offline test adapter (layer C).
 *
 * Zero network, deterministic synthetic identifiers, no clock, no randomness.
 * It cannot be selected in a production context: `selectProviderAdapter` refuses
 * with TEST_ADAPTER_IN_PRODUCTION_CONTEXT whenever the runtime context is not
 * TEST, and a HOSTED selection is refused with LIVE_PROVIDER_NOT_CONFIGURED
 * because no live client exists.
 *
 * Trust boundary T6/T7: no secrets, no network, unreachable in production.
 */

import type {
  AdapterOutcome,
  AdapterRefusalCode,
  PaymentProviderAdapter,
  ProviderSession,
  ProviderSessionRequest,
} from './provider-adapter';
import type { RuntimeContext } from './checkout-eligibility';
import { fnv1aHex } from './digest';
import { makeMoney } from './money';

export const OFFLINE_TEST_ADAPTER: PaymentProviderAdapter = Object.freeze({
  id: 'MC26-OFFLINE-TEST-ADAPTER',
  isTestAdapter: true,
  networkCapable: false,
  createHostedSession(request: ProviderSessionRequest): AdapterOutcome {
    const session: ProviderSession = {
      sessionId: `MC26-TESTONLY-SESSION-${fnv1aHex(request.intentId)}`,
      intentId: request.intentId,
      amount: makeMoney(request.amount.amountMinor, request.amount.currency),
      tokenized: true,
      synthetic: true,
    };
    return { ok: true, session: Object.freeze(session) };
  },
});

export type AdapterSelection = 'OFFLINE_TEST' | 'HOSTED';

export type AdapterSelectionResult =
  | { readonly ok: true; readonly adapter: PaymentProviderAdapter }
  | { readonly ok: false; readonly code: AdapterRefusalCode; readonly detail: string };

export function selectProviderAdapter(
  selection: unknown,
  context: RuntimeContext,
): AdapterSelectionResult {
  if (selection !== 'OFFLINE_TEST' && selection !== 'HOSTED') {
    return {
      ok: false,
      code: 'LIVE_PROVIDER_NOT_CONFIGURED',
      detail: 'unknown adapter selection',
    };
  }
  if (selection === 'HOSTED') {
    return {
      ok: false,
      code: 'LIVE_PROVIDER_NOT_CONFIGURED',
      detail: 'no live provider client exists in MC-26',
    };
  }
  if (context !== 'TEST') {
    return {
      ok: false,
      code: 'TEST_ADAPTER_IN_PRODUCTION_CONTEXT',
      detail: 'the offline test adapter cannot be selected outside a TEST context',
    };
  }
  return { ok: true, adapter: OFFLINE_TEST_ADAPTER };
}

export const TEST_ADAPTER_FACTS = Object.freeze({
  adapterId: OFFLINE_TEST_ADAPTER.id,
  isTestAdapter: true,
  networkCapable: false,
  networkCallsMade: 0,
  selectableInProduction: false,
});
