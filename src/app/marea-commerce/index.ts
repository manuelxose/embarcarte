/**
 * MC-26 transaction domain — public surface (internal, test-only).
 *
 * This module exposes NO public route, endpoint or network capability. The
 * production bundle must not import this tree; the internal preview and the
 * confined validator do.
 *
 * Trust boundary T7: no public surface and no production bundle exposure.
 */

export * from './money';
export * from './checkout-eligibility';
export * from './provider-adapter';
export * from './test-adapter';
export * from './payment-state-machine';
export * from './webhook';
export * from './invoice';
export * from './subscription';
export { fnv1aHex } from './digest';
