/**
 * MC-26 hosted/tokenized provider adapter contract (layer C).
 *
 * An explicit, vendor-neutral INTERFACE only. No live client exists in MC-26 and
 * none may contact a network. A hosted/tokenized provider collects and tokenises
 * card data; the adapter never sees or stores card data, CVV or magnetic-stripe
 * data and only ever references a synthetic token/session.
 *
 * Trust boundary T4 (no card data) and T6 (no secrets, no network).
 */

import type { Money } from './money';

export const PROVIDER_EVENT_TYPES = ['AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'] as const;

export type ProviderEventType = (typeof PROVIDER_EVENT_TYPES)[number];

export interface ProviderSessionRequest {
  readonly intentId: string;
  readonly amount: Money;
}

export interface ProviderSession {
  readonly sessionId: string;
  readonly intentId: string;
  readonly amount: Money;
  /** Hosted/tokenized: the adapter references a synthetic token, never card data. */
  readonly tokenized: true;
  readonly synthetic: true;
}

export type AdapterRefusalCode =
  | 'TEST_ADAPTER_IN_PRODUCTION_CONTEXT'
  | 'LIVE_PROVIDER_NOT_CONFIGURED';

export type AdapterOutcome =
  | { readonly ok: true; readonly session: ProviderSession }
  | { readonly ok: false; readonly code: AdapterRefusalCode; readonly detail: string };

export interface PaymentProviderAdapter {
  readonly id: string;
  readonly isTestAdapter: boolean;
  /** MC-26 adapters never contact a network. */
  readonly networkCapable: false;
  createHostedSession(request: ProviderSessionRequest): AdapterOutcome;
}
