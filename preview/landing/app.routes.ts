import { Routes } from '@angular/router';
import { CATALOG_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/catalog-identity';

/**
 * Isolated preview routes.
 *
 * `/marea` and `/en/marea` emulate the future public paths, but only inside
 * this loopback-only application. The root alias exists for developer
 * convenience and is documented as a preview artefact. The three MC-20
 * catalogue pages use the internal namespace `internal/catalog/*` because no
 * public route is approved for them: every MC-15 proposed family route stays
 * `PROPOSED_INTERNAL_NOT_DEPLOYABLE`.
 *
 * These routes are never mounted in the public application.
 */
const catalogRoutes: Routes = CATALOG_PREVIEW_ROUTES.map((route) => ({
  path: route.path,
  loadComponent: () => import('./catalog-preview').then((m) => m.CatalogPreview),
  data: { family: route.familyId, locale: route.locale },
}));

export const landingPreviewRoutes: Routes = [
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
  {
    path: '**',
    loadComponent: () => import('./preview-not-found').then((m) => m.LandingPreviewNotFound),
  },
];
