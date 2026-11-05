/**
 * MC-26 invoice lifecycle and accounting-state model (layer E).
 *
 * The lifecycle ceiling is DRAFT. LEGALLY_ISSUED is present in the vocabulary but
 * has NO inbound transition: legal issuance requires a verified seller legal
 * identity, tax confirmation and an invoice-numbering authority, none of which
 * exists in MC-26 (MC-14 §4). No invoice number, VAT rate or legal identity is
 * invented.
 *
 * Trust boundary T8: legal issuance is unreachable by construction.
 */

import type { Money } from './money';
import { makeMoney } from './money';

export const INVOICE_STATES = ['PREVIEW', 'DRAFT', 'LEGALLY_ISSUED'] as const;

export type InvoiceState = (typeof INVOICE_STATES)[number];

export const ACCOUNTING_STATES = [
  'UNPOSTED',
  'POSTED',
  'RECONCILED',
  'RECONCILIATION_REQUIRED',
] as const;

export type AccountingState = (typeof ACCOUNTING_STATES)[number];

export interface InvoiceRecord {
  readonly invoiceId: string;
  readonly state: InvoiceState;
  readonly accountingState: AccountingState;
  readonly amount: Money;
  /** Seller legal identity. Always null in MC-26: no legal identity exists. */
  readonly legalIdentity: string | null;
  readonly synthetic: true;
}

export const INVOICE_REFUSAL_CODES = [
  'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
  'INVOICE_REQUIRES_LEGAL_IDENTITY',
  'ILLEGAL_INVOICE_TRANSITION',
] as const;

export type InvoiceRefusalCode = (typeof INVOICE_REFUSAL_CODES)[number];

export interface InvoiceTransition {
  readonly from: InvoiceState;
  readonly to: InvoiceState;
  readonly trigger: string;
}

/** PREVIEW -> DRAFT. No transition enters LEGALLY_ISSUED. */
export const INVOICE_TRANSITIONS: readonly InvoiceTransition[] = [
  { from: 'PREVIEW', to: 'DRAFT', trigger: 'CREATE_DRAFT' },
];

export function createInvoicePreview(invoiceId: string, amount: Money): InvoiceRecord {
  const record: InvoiceRecord = {
    invoiceId,
    state: 'PREVIEW',
    accountingState: 'UNPOSTED',
    amount: makeMoney(amount.amountMinor, amount.currency),
    legalIdentity: null,
    synthetic: true,
  };
  return Object.freeze(record);
}

export type InvoiceTransitionResult =
  | { readonly ok: true; readonly invoice: InvoiceRecord }
  | { readonly ok: false; readonly code: InvoiceRefusalCode; readonly detail: string };

/** Advance the invoice state along the (single) legal transition. */
export function advanceInvoice(record: InvoiceRecord, trigger: string): InvoiceTransitionResult {
  const match = INVOICE_TRANSITIONS.find(
    (transition) => transition.from === record.state && transition.trigger === trigger,
  );
  if (!match) {
    return {
      ok: false,
      code: 'ILLEGAL_INVOICE_TRANSITION',
      detail: `no legal invoice transition from ${record.state} via ${trigger}`,
    };
  }
  const next: InvoiceRecord = { ...record, state: match.to };
  return { ok: true, invoice: Object.freeze(next) };
}

export interface InvoiceIssuanceContext {
  readonly legalIdentity: string | null;
  readonly taxConfirmation: boolean;
  readonly invoiceNumberingAuthority: boolean;
}

/**
 * Attempt to move an invoice into LEGALLY_ISSUED. Always refused in MC-26: without
 * a verified legal identity it is INVOICE_REQUIRES_LEGAL_IDENTITY, and even with
 * one there is no tax confirmation or numbering authority, so the state is
 * unreachable (INVOICE_LEGAL_ISSUANCE_PROHIBITED).
 */
export function attemptLegalIssuance(
  record: InvoiceRecord,
  context: InvoiceIssuanceContext,
): InvoiceTransitionResult {
  if (record.legalIdentity === null || record.legalIdentity === '') {
    return {
      ok: false,
      code: 'INVOICE_REQUIRES_LEGAL_IDENTITY',
      detail: 'no verified seller legal identity exists',
    };
  }
  if (!context.taxConfirmation || !context.invoiceNumberingAuthority) {
    return {
      ok: false,
      code: 'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
      detail:
        'LEGALLY_ISSUED is unreachable without tax confirmation and an invoice-numbering authority',
    };
  }
  // Unreachable in MC-26: even with every prerequisite present, no legal invoice
  // may be issued by this milestone.
  return {
    ok: false,
    code: 'INVOICE_LEGAL_ISSUANCE_PROHIBITED',
    detail: 'legal invoice issuance is prohibited in MC-26',
  };
}

export type AccountingTransitionResult =
  | { readonly ok: true; readonly invoice: InvoiceRecord }
  | { readonly ok: false; readonly code: InvoiceRefusalCode; readonly detail: string };

/** Record an invoice in the test ledger (accounting state UNPOSTED -> POSTED). */
export function postInvoice(record: InvoiceRecord): AccountingTransitionResult {
  if (record.accountingState !== 'UNPOSTED') {
    return {
      ok: false,
      code: 'ILLEGAL_INVOICE_TRANSITION',
      detail: `cannot post from accounting state ${record.accountingState}`,
    };
  }
  const next: InvoiceRecord = { ...record, accountingState: 'POSTED' };
  return { ok: true, invoice: Object.freeze(next) };
}

/** Reconcile a posted invoice against a matched (or mismatched) provider event. */
export function reconcileInvoice(record: InvoiceRecord, matched: boolean): AccountingTransitionResult {
  if (record.accountingState !== 'POSTED') {
    return {
      ok: false,
      code: 'ILLEGAL_INVOICE_TRANSITION',
      detail: `cannot reconcile from accounting state ${record.accountingState}`,
    };
  }
  const next: InvoiceRecord = {
    ...record,
    accountingState: matched ? 'RECONCILED' : 'RECONCILIATION_REQUIRED',
  };
  return { ok: true, invoice: Object.freeze(next) };
}

export const INVOICE_FACTS = Object.freeze({
  stateCount: INVOICE_STATES.length,
  legallyIssuedReachable: false,
  ceilingState: 'DRAFT' as const,
  accountingStates: ACCOUNTING_STATES,
});
