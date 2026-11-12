/**
 * MC-26 subscription lifecycle (layer F), derived from MC-16.
 *
 * The ceiling is a TEST entitlement: a synthetic grant with basis SYNTHETIC_TEST
 * and synthetic=true. A real subscription or real entitlement grant is
 * unreachable: billing is not implemented, checkout is not authorised, and no
 * live recurring charge exists (MC-16 §8, §9).
 *
 * Trust boundary T8: real entitlement is unreachable by construction.
 */

export const PLAN_LIFECYCLE_STATES = ['DEFINED_NOT_ACTIVE', 'SUSPENDED', 'RETIRED'] as const;

export type PlanLifecycleState = (typeof PLAN_LIFECYCLE_STATES)[number];

export const BILLING_MODES = ['DEFINED_NOT_ACTIVE', 'CONTRACT_ONLY'] as const;

export type BillingMode = (typeof BILLING_MODES)[number];

export const GRANT_STATES = ['DRAFT', 'ACTIVE', 'EXPIRED', 'REVOKED'] as const;

export type GrantState = (typeof GRANT_STATES)[number];

export const GRANT_BASIS = ['SYNTHETIC_TEST', 'CONTRACT', 'PURCHASE', 'MIGRATION'] as const;

export type GrantBasis = (typeof GRANT_BASIS)[number];

export const SUBSCRIPTION_STATES = [
  'TEST_SUBSCRIPTION_DEFINED',
  'TEST_ENTITLEMENT_GRANTED',
  'TEST_ENTITLEMENT_EXPIRED',
  'TEST_ENTITLEMENT_REVOKED',
] as const;

export type SubscriptionState = (typeof SUBSCRIPTION_STATES)[number];

export type GrantScopeType = 'ACCOUNT' | 'ORGANIZATION' | 'TENANT' | 'VESSEL' | 'DEVICE';

export interface TestEntitlementGrant {
  readonly grantId: string;
  readonly entitlementId: string;
  readonly state: GrantState;
  readonly basis: 'SYNTHETIC_TEST';
  readonly synthetic: true;
  readonly scopeType: GrantScopeType;
  readonly scopeId: string;
}

export interface SubscriptionRecord {
  readonly subscriptionId: string;
  readonly planId: string;
  readonly state: SubscriptionState;
  readonly grant: TestEntitlementGrant | null;
  readonly synthetic: true;
  readonly realSubscription: false;
}

export const SUBSCRIPTION_REFUSAL_CODES = [
  'REAL_ENTITLEMENT_GRANT_PROHIBITED',
  'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
  'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED',
  'ILLEGAL_SUBSCRIPTION_TRANSITION',
] as const;

export type SubscriptionRefusalCode = (typeof SUBSCRIPTION_REFUSAL_CODES)[number];

export type SubscriptionResult =
  | { readonly ok: true; readonly subscription: SubscriptionRecord }
  | { readonly ok: false; readonly code: SubscriptionRefusalCode; readonly detail: string };

export function createTestSubscription(subscriptionId: string, planId: string): SubscriptionRecord {
  const record: SubscriptionRecord = {
    subscriptionId,
    planId,
    state: 'TEST_SUBSCRIPTION_DEFINED',
    grant: null,
    synthetic: true,
    realSubscription: false,
  };
  return Object.freeze(record);
}

export interface GrantRequest {
  readonly basis: GrantBasis;
  readonly synthetic: boolean;
  readonly entitlementId: string;
  readonly scopeType: GrantScopeType;
  readonly scopeId: string;
}

export type GrantResult =
  | { readonly ok: true; readonly subscription: SubscriptionRecord }
  | { readonly ok: false; readonly code: SubscriptionRefusalCode; readonly detail: string };

/**
 * Create a (synthetic) entitlement grant. A real grant — basis other than
 * SYNTHETIC_TEST or synthetic !== true — is refused; when it is requested from a
 * synthetic test subscription the refusal is REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED.
 */
export function createEntitlementGrant(
  subscription: SubscriptionRecord,
  request: GrantRequest,
): GrantResult {
  const wantsReal = request.basis !== 'SYNTHETIC_TEST' || request.synthetic !== true;
  if (wantsReal) {
    if (subscription.synthetic === true) {
      return {
        ok: false,
        code: 'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED',
        detail: 'a synthetic test subscription cannot yield a real entitlement grant',
      };
    }
    return {
      ok: false,
      code: 'REAL_ENTITLEMENT_GRANT_PROHIBITED',
      detail: 'real entitlement grants are prohibited in MC-26',
    };
  }

  const grant: TestEntitlementGrant = {
    grantId: `MC26-TESTONLY-GRANT-${subscription.subscriptionId}`,
    entitlementId: request.entitlementId,
    state: 'ACTIVE',
    basis: 'SYNTHETIC_TEST',
    synthetic: true,
    scopeType: request.scopeType,
    scopeId: request.scopeId,
  };
  const next: SubscriptionRecord = {
    ...subscription,
    state: 'TEST_ENTITLEMENT_GRANTED',
    grant: Object.freeze(grant),
  };
  return { ok: true, subscription: Object.freeze(next) };
}

export interface ActivationContext {
  readonly billingImplemented: boolean;
  readonly checkoutAuthorized: boolean;
  readonly planActive: boolean;
}

/**
 * Activating a real subscription is always refused in MC-26: billing is not
 * implemented, checkout is not authorised and no plan is active.
 */
export function attemptRealSubscriptionActivation(
  _subscription: SubscriptionRecord,
  context: ActivationContext,
): SubscriptionResult {
  if (!context.billingImplemented || !context.checkoutAuthorized || !context.planActive) {
    return {
      ok: false,
      code: 'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
      detail:
        'real subscription activation requires billing, checkout authorisation and an active plan, none of which exists',
    };
  }
  // Unreachable: every flag is false in MC-26; even if they were true, a real
  // subscription remains prohibited by the milestone.
  return {
    ok: false,
    code: 'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
    detail: 'real subscription activation is not authorised in MC-26',
  };
}

export interface SubscriptionTransition {
  readonly from: SubscriptionState;
  readonly to: SubscriptionState;
  readonly trigger: string;
}

export const SUBSCRIPTION_TRANSITIONS: readonly SubscriptionTransition[] = [
  { from: 'TEST_SUBSCRIPTION_DEFINED', to: 'TEST_ENTITLEMENT_GRANTED', trigger: 'GRANT_TEST_ENTITLEMENT' },
  { from: 'TEST_ENTITLEMENT_GRANTED', to: 'TEST_ENTITLEMENT_EXPIRED', trigger: 'EXPIRE' },
  { from: 'TEST_ENTITLEMENT_GRANTED', to: 'TEST_ENTITLEMENT_REVOKED', trigger: 'REVOKE' },
];

/** Advance the test subscription along its legal transitions. */
export function transitionSubscription(
  record: SubscriptionRecord,
  trigger: string,
): SubscriptionResult {
  const match = SUBSCRIPTION_TRANSITIONS.find(
    (transition) => transition.from === record.state && transition.trigger === trigger,
  );
  if (!match) {
    return {
      ok: false,
      code: 'ILLEGAL_SUBSCRIPTION_TRANSITION',
      detail: `no legal subscription transition from ${record.state} via ${trigger}`,
    };
  }
  const next: SubscriptionRecord = { ...record, state: match.to };
  return { ok: true, subscription: Object.freeze(next) };
}

export const SUBSCRIPTION_FACTS = Object.freeze({
  realSubscriptionsActivated: 0,
  realEntitlementsGranted: 0,
  billingImplemented: false,
  checkoutAuthorized: false,
  syntheticOnly: true,
  ceilingState: 'TEST_ENTITLEMENT_GRANTED' as const,
});
