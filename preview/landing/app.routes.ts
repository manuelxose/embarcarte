import { Routes } from '@angular/router';
import { CATALOG_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/catalog-identity';
import { BUNDLE_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/bundle-identity';
import { CONFIGURATOR_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/configurator-identity';
import { GOVERNANCE_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/governance-identity';
import { PAYMENTS_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/payments-identity';
import { SEGMENT_PREVIEW_ROUTES } from '../../src/app/marea-segments/models/segment-identity';

/**
 * Isolated preview routes.
 *
 * `/marea` and `/en/marea` emulate the future public paths, but only inside
 * this loopback-only application. The root alias exists for developer
 * convenience and is documented as a preview artefact. The MC-20..MC-22
 * catalogue pages and the MC-23 bundle comparison use the internal namespace
 * `internal/catalog/*` because no public route is approved for them: every
 * MC-15 proposed family route stays `PROPOSED_INTERNAL_NOT_DEPLOYABLE`.
 *
 * These routes are never mounted in the public application.
 */
const catalogRoutes: Routes = CATALOG_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./catalog-preview').then((m) => m.CatalogPreview),
  data: { family: route.familyId, locale: route.locale },
}));

const bundleRoutes: Routes = BUNDLE_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./bundle-preview').then((m) => m.BundlePreview),
  data: { locale: route.locale },
}));

const configuratorRoutes: Routes = CONFIGURATOR_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./configurator-preview').then((m) => m.ConfiguratorPreview),
  data: { locale: route.locale },
}));

const governanceRoutes: Routes = GOVERNANCE_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./governance-preview').then((m) => m.GovernancePreview),
  data: { locale: route.locale },
}));

const paymentsRoutes: Routes = PAYMENTS_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./payments-preview').then((m) => m.PaymentsPreview),
  data: { locale: route.locale },
}));

const segmentRoutes: Routes = SEGMENT_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./segment-preview').then((m) => m.SegmentPreview),
  data: { segment: route.segmentId, locale: route.locale },
}));

export const landingPreviewRoutes: Routes = [
  { path: 'internal/demo', loadComponent: () => import('./mc33-demo').then((m) => m.Mc33Demo) },
  {
    path: 'internal/assets',
    loadComponent: () => import('./asset-preview').then((m) => m.AssetPreview),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./landing-preview').then((m) => m.LandingPreview),
    data: { locale: 'es' },
  },
  {
    path: 'marea',
    loadComponent: () => import('./landing-preview').then((m) => m.LandingPreview),
    data: { locale: 'es' },
  },
  {
    path: 'en/marea',
    loadComponent: () => import('./landing-preview').then((m) => m.LandingPreview),
    data: { locale: 'en' },
  },
  ...catalogRoutes,
  ...bundleRoutes,
  ...configuratorRoutes,
  ...governanceRoutes,
  ...paymentsRoutes,
  ...segmentRoutes,
  {
    path: '**',
    loadComponent: () => import('./preview-not-found').then((m) => m.LandingPreviewNotFound),
  },
];
