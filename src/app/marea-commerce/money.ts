/**
 * MC-26 domain money model (role deliverable A; cross-cutting).
 *
 * Money is represented ONLY as integer minor units with an explicit currency.
 * Floating point is forbidden for amounts: `parseMoney` rejects any non-integer
 * value and the module performs no arithmetic that could introduce a float.
 *
 * A client-supplied amount is never authoritative: the server-side domain derives
 * the authoritative amount from the (test) target registry and the order intent.
 * The constant CLIENT_AMOUNT_IGNORED records that rule as an outcome note.
 *
 * Trust boundary T3: integer minor units, explicit currency, no floats.
 */

export type CurrencyCode = string;

export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export const MONEY_REFUSAL_CODES = [
  'AMOUNT_NOT_INTEGER_MINOR',
  'AMOUNT_NOT_POSITIVE',
  'CURRENCY_REQUIRED',
] as const;

export type MoneyRefusalCode = (typeof MONEY_REFUSAL_CODES)[number];

export type MoneyParseResult =
  | { readonly ok: true; readonly money: Money }
  | { readonly ok: false; readonly code: MoneyRefusalCode; readonly detail: string };

const CURRENCY_PATTERN = /^[A-Z]{3}$/u;

/** An explicit ISO-style currency code: exactly three uppercase letters. */
export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && CURRENCY_PATTERN.test(value);
}

function refuse(code: MoneyRefusalCode, detail: string): MoneyParseResult {
  return { ok: false, code, detail };
}

/** Parse an untrusted money shape into an immutable Money, or a named refusal. */
export function parseMoney(input: unknown): MoneyParseResult {
  if (input === null || typeof input !== 'object') {
    return refuse(
      'AMOUNT_NOT_INTEGER_MINOR',
      'money must be an object with amountMinor and currency',
    );
  }
  const candidate = input as { amountMinor?: unknown; currency?: unknown };
  const { amountMinor, currency } = candidate;
  if (typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor)) {
    return refuse(
      'AMOUNT_NOT_INTEGER_MINOR',
      'amountMinor must be a safe integer number of minor units',
    );
  }
  if (amountMinor <= 0) {
    return refuse('AMOUNT_NOT_POSITIVE', 'amountMinor must be greater than zero');
  }
  if (!isCurrencyCode(currency)) {
    return refuse(
      'CURRENCY_REQUIRED',
      'currency must be an explicit three-letter uppercase code',
    );
  }
  const money: Money = { amountMinor, currency };
  return { ok: true, money: Object.freeze(money) };
}

export type MoneyMatchCode = 'OK' | 'AMOUNT_MISMATCH' | 'CURRENCY_MISMATCH';

/**
 * Construct an immutable Money from already-validated parts.
 *
 * Every transaction object (order intent, provider session, invoice) embeds an
 * amount, and reconciling that amount is authoritative for the payment binding.
 * Callers that build a Money literal inline would leave the nested object
 * mutable, so a caller could rewrite an intent from 19 900 EUR to 1 ZZZ after
 * creation (defect D-MC26-03). Always build Money through this function or
 * `parseMoney`, never as an inline object literal.
 */
export function makeMoney(amountMinor: number, currency: CurrencyCode): Money {
  return Object.freeze({ amountMinor, currency });
}

/** Compare an authoritative intent amount with a provider event amount. */
export function moneyMatches(intent: Money, event: Money): MoneyMatchCode {
  if (intent.currency !== event.currency) return 'CURRENCY_MISMATCH';
  if (intent.amountMinor !== event.amountMinor) return 'AMOUNT_MISMATCH';
  return 'OK';
}

/**
 * Outcome note (not a refusal): a client-supplied amount is discarded. The
 * authoritative amount is always computed server-side from the target registry.
 */
export const CLIENT_AMOUNT_IGNORED = 'CLIENT_AMOUNT_IGNORED' as const;

export const MONEY_FACTS = Object.freeze({
  representation: 'INTEGER_MINOR_UNITS' as const,
  floatingPointForPersistence: false,
  explicitCurrencyRequired: true,
  refusalCodes: MONEY_REFUSAL_CODES,
});
