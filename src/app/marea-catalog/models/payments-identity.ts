/**
 * MC-26 internal preview route for the transaction screen.
 *
 * Like the nine family pages, the MC-23 bundle comparison, the MC-24
 * configurator and the MC-25 governance screen, this is an INTERNAL preview
 * page: internal namespace, loopback reachable only, no canonical, no hreflang,
 * no social card, no structured data, noindex. It registers no public route, no
 * payment endpoint and no sitemap entry.
 *
 * It is a test-domain inspection surface. Nothing on it can create an order,
 * capture a payment, issue an invoice or activate a subscription.
 */
export interface PaymentsPreviewRoute {
  readonly locale: 'es' | 'en';
  /** Angular route path without a leading slash. */
  readonly path: string;
  readonly renderMode: 'Server';
}

/** Internal preview namespace. Never mounted in the production application. */
export const PAYMENTS_PREVIEW_NAMESPACE = 'internal/catalog/payments';

export const PAYMENTS_PREVIEW_ROUTES: readonly PaymentsPreviewRoute[] = Object.freeze([
  { locale: 'es', path: PAYMENTS_PREVIEW_NAMESPACE, renderMode: 'Server' },
  { locale: 'en', path: `en/${PAYMENTS_PREVIEW_NAMESPACE}`, renderMode: 'Server' },
]);

/** Fail-closed facts shared by both locales. */
export const PAYMENTS_PREVIEW_IDENTITY = Object.freeze({
  milestone: 'MC-26',
  routeStatus: 'PROPOSED_INTERNAL_NOT_DEPLOYABLE',
  classification: 'SYNTHETIC_TEST_ONLY',
  commercialAvailability: 'NOT_FOR_SALE',
  publicRouteRegistered: false,
  publicEndpointExists: false,
  publicationAuthorized: false,
  indexationAuthorized: false,
  sitemapEligible: false,
  leadCapture: false,
  realOrderAction: false,
  realPaymentAction: false,
  cardDataCollected: false,
  customerDataCollected: false,
  durablePersistence: false,
  liveProviderContacted: false,
  productionBundleExposure: false,
  legalInvoiceIssuance: false,
  realSubscriptionActivation: false,
} as const);

/**
 * The immutable external gates from `MC26-SCOPE-CONTRACT.md` §6. No internal
 * result closes any of them; the preview displays them, it never edits them.
 */
export const PAYMENTS_EXTERNAL_GATES: readonly {
  readonly gateId: string;
  readonly value: string;
}[] = Object.freeze([
  { gateId: 'TRADEMARK_LEGAL_CLEARANCE', value: 'NOT_GRANTED' },
  { gateId: 'MAREA_PUBLIC_USE', value: 'NO_GO' },
  { gateId: 'SOURCE_IP_CLEARANCE', value: 'NOT_CLEARED' },
  { gateId: 'LICENSING_RIGHTS_GRANTED', value: 'false' },
  { gateId: 'PRICE_APPROVED', value: 'NONE' },
  { gateId: 'COMMERCIAL_AVAILABILITY', value: 'NOT_FOR_SALE' },
  { gateId: 'PUBLICATION_AUTHORIZED', value: 'false' },
  { gateId: 'INDEXATION_AUTHORIZED', value: 'false' },
  { gateId: 'PRODUCTION_DEPLOYMENT', value: 'NOT_AUTHORIZED' },
  { gateId: 'GATE-PRIVACY-DPA-DPIA', value: 'BLOCKED' },
  { gateId: 'GATE-PAYMENTS', value: 'BLOCKED' },
  { gateId: 'PILOT_SAFETY_GATE', value: 'BLOCKED' },
]);
