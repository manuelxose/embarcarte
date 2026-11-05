import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * MC-26 internal transaction preview end-to-end suite.
 *
 * Proves, against the real loopback SSR preview (never a static fixture):
 *   - SSR renders the transaction screen for both locales with noindex, no
 *     canonical/hreflang/social/JSON-LD metadata and no public route;
 *   - every canonical edition and bundle is shown as NOT_ORDERABLE with the
 *     readiness reasons the domain engine returned;
 *   - the synthetic MC26-TESTONLY- namespace is eligible only in TEST and the
 *     unknown-target path is refused;
 *   - the payment machine exposes only its 8 legal transitions, CAPTURED is
 *     reachable only from AUTHORIZED, REFUNDED is terminal, and a caller-built
 *     event or a client confirmation is refused with
 *     FORGED_PAYMENT_CONFIRMATION;
 *   - webhook outcomes, the invoice DRAFT ceiling and the synthetic
 *     subscription ceiling are rendered from the domain;
 *   - there is no card/PAN field, no form, no button and no real payment, order
 *     or checkout link anywhere on the page;
 *   - axe-core reports no critical or serious violation;
 *   - keyboard operation reaches the scrollable matrices and nothing overflows
 *     horizontally at 320/390/768/1440.
 */

const PAGES = [
  { path: '/internal/catalog/payments', locale: 'es' },
  { path: '/en/internal/catalog/payments', locale: 'en' },
] as const;

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 720 },
] as const;

const PUBLIC_METADATA_MARKERS = [
  'rel="canonical"',
  'hreflang=',
  'property="og:',
  'name="twitter:',
  'application/ld+json',
];

const EXPECTED_EDITION_COUNT = 26;
const EXPECTED_BUNDLE_COUNT = 6;

test.describe('MC-26 payments @mc26 - SSR and isolation', () => {
  for (const pageConfig of PAGES) {
    test(`@mc26 SSR ${pageConfig.locale} ${pageConfig.path}: 200, noindex, no public metadata`, async ({
      request,
    }) => {
      const response = await request.get(pageConfig.path);
      expect(response.status()).toBe(200);
      expect(response.headers()['x-robots-tag']).toContain('noindex, nofollow, noarchive');
      const html = await response.text();
      for (const marker of PUBLIC_METADATA_MARKERS) {
        expect(html, `${pageConfig.path} emits ${marker}`).not.toContain(marker);
      }
      expect(html).toContain('data-marea-preview="internal-not-published"');
      expect(html).toContain('name="marea-publication" content="NOT_AUTHORIZED"');
      expect(html).toContain('data-mc26-payments');
      // The classification banner and the synthetic targets are server-rendered.
      expect(html).toContain('SYNTHETIC / TEST ONLY — NOT FOR SALE');
      expect(html).toContain('data-mc26-target=');
      expect(html).toContain('NOT_ORDERABLE');
      // The forged-event refusal is computed by the domain at render time.
      expect(html).toContain('data-mc26-forged-event-code');
      expect(html).toContain('FORGED_PAYMENT_CONFIRMATION');
    });
  }

  test('@mc26 internal health reports the payments paths and no publication', async ({
    request,
  }) => {
    const response = await request.get('/__preview/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.publication).toBe('NOT_AUTHORIZED');
    expect(body.indexation).toContain('noindex');
    expect(body.paymentsPaths).toEqual([
      '/internal/catalog/payments',
      '/en/internal/catalog/payments',
    ]);
  });

  test('@mc26 no public checkout, payment or cart route is served', async ({ request }) => {
    for (const path of [
      '/checkout',
      '/en/checkout',
      '/payments',
      '/en/payments',
      '/pay',
      '/cart',
      '/internal/catalog/checkout',
      '/internal/catalog/payment',
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(404);
    }
  });
});

test.describe('MC-26 payments @mc26 - catalogue eligibility and synthetic namespace', () => {
  test('@mc26 every canonical edition and bundle is rendered NOT_ORDERABLE with reasons', async ({
    page,
  }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-eligibility-verdict]')).toBeVisible();
    await expect(page.locator('[data-mc26-catalogue-targets]')).toHaveText(
      String(EXPECTED_EDITION_COUNT + EXPECTED_BUNDLE_COUNT),
    );
    await expect(page.locator('[data-mc26-eligible-targets]')).toHaveText('0');
    await expect(page.locator('[data-mc26-readiness-version]')).toHaveText('mc25-readiness/1.0.0');

    const rows = page.locator('[data-mc26-target]');
    await expect(rows).toHaveCount(EXPECTED_EDITION_COUNT + EXPECTED_BUNDLE_COUNT);
    await expect(page.locator('[data-mc26-kind="EDITION"]')).toHaveCount(EXPECTED_EDITION_COUNT);
    await expect(page.locator('[data-mc26-kind="BUNDLE"]')).toHaveCount(EXPECTED_BUNDLE_COUNT);
    await expect(page.locator('[data-mc26-eligible="true"]')).toHaveCount(0);

    const numberOfRows = await rows.count();
    for (let index = 0; index < numberOfRows; index += 1) {
      const row = rows.nth(index);
      await expect(row).toHaveAttribute('data-mc26-eligible', 'false');
      await expect(row).toHaveAttribute('data-mc26-code', 'NOT_ORDERABLE');
      const reasons = await row.locator('[data-mc26-reason]').count();
      expect(reasons, `row ${index} lists no readiness reason`).toBeGreaterThan(0);
    }

    // Known named targets resolve, including a bundle and the PILOT safety case.
    for (const target of ['NAV-ESSENTIAL', 'NAV-PRO', 'PILOT-COASTAL', 'START', 'COMPLETE']) {
      await expect(page.locator(`[data-mc26-target="${target}"]`)).toBeVisible();
    }
    await expect(page.locator('[data-mc26-target="PILOT-COASTAL"]')).toContainText(
      'SAFETY_BLOCKED',
    );
    await expect(page.locator('[data-mc26-target="NAV-ESSENTIAL"]')).toContainText(
      'PRICE_NOT_APPROVED',
    );
  });

  test('@mc26 the TESTONLY namespace is synthetic and refused outside TEST', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    const synthetic = page.locator('[data-mc26-test-target]');
    await expect(synthetic).toHaveCount(2);
    await expect(
      page.locator('[data-mc26-test-target][data-mc26-test-eligible="false"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-mc26-test-target="MC26-TESTONLY-NAV-PRO"]')).toContainText(
      'TEST_TARGET_IN_PRODUCTION_CONTEXT',
    );
    await expect(page.locator('[data-mc26-unknown-target]')).toContainText('UNKNOWN_TARGET');
    await expect(page.locator('[data-mc26-payments]')).toContainText(
      'No es un producto ni un SKU comercial',
    );
  });

  test('@mc26 adapter selection refuses production and the live provider', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(
      page.locator(
        '[data-mc26-adapter-selection="OFFLINE_TEST"][data-mc26-adapter-context="PRODUCTION"]',
      ),
    ).toContainText('TEST_ADAPTER_IN_PRODUCTION_CONTEXT');
    await expect(
      page.locator('[data-mc26-adapter-selection="HOSTED"][data-mc26-adapter-context="TEST"]'),
    ).toContainText('LIVE_PROVIDER_NOT_CONFIGURED');
    await expect(
      page.locator(
        '[data-mc26-adapter-selection="OFFLINE_TEST"][data-mc26-adapter-context="TEST"]',
      ),
    ).toContainText('MC26-OFFLINE-TEST-ADAPTER');
  });
});

test.describe('MC-26 payments @mc26 - payment, webhook, invoice and subscription', () => {
  test('@mc26 only the eight legal payment transitions exist and capture needs AUTHORIZED', async ({
    page,
  }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-payment-state]')).toHaveCount(8);
    const transitions = page.locator('[data-mc26-transition]');
    await expect(transitions).toHaveCount(8);
    await expect(transitions.and(page.locator('[data-permitted="false"]'))).toHaveCount(0);

    const captures = page.locator('[data-mc26-transition][data-to="CAPTURED"]');
    await expect(captures).toHaveCount(1);
    await expect(captures).toHaveAttribute('data-from', 'AUTHORIZED');
    await expect(page.locator('[data-mc26-transition][data-from="REFUNDED"]')).toHaveCount(0);

    for (const code of [
      'ILLEGAL_PAYMENT_TRANSITION',
      'FORGED_PAYMENT_CONFIRMATION',
      'EXPIRED_CHECKOUT_CONFIRMATION',
      'DOUBLE_REFUND_REJECTED',
      'MUTATION_REJECTED',
      'UNKNOWN_PAYMENT_STATE',
    ]) {
      await expect(page.locator(`[data-mc26-payment-refusal][data-code="${code}"]`)).toBeVisible();
    }
  });

  test('@mc26 a caller-built event and a client confirmation are refused', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-forged-event-code]')).toHaveText(
      'FORGED_PAYMENT_CONFIRMATION',
    );
    await expect(page.locator('[data-mc26-client-confirmation-code]')).toHaveText(
      'FORGED_PAYMENT_CONFIRMATION',
    );
    await expect(page.locator('[data-mc26-no-client-confirmation]')).toContainText(
      'FORGED_PAYMENT_CONFIRMATION',
    );
  });

  test('@mc26 webhook outcomes and reconciliation routing are rendered from the domain', async ({
    page,
  }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-webhook-outcome]')).toHaveCount(4);
    await expect(page.locator('[data-mc26-webhook-outcome="REJECTED"]')).toContainText(
      'WEBHOOK_SIGNATURE_MISSING',
    );
    await expect(page.locator('[data-mc26-webhook-outcome="REJECTED"]')).toContainText(
      'WEBHOOK_TIMESTAMP_EXPIRED',
    );
    await expect(page.locator('[data-mc26-webhook-outcome="REJECTED"]')).toContainText(
      'WEBHOOK_REPLAY',
    );
    await expect(
      page.locator('[data-mc26-webhook-outcome="RECONCILIATION_REQUIRED"]'),
    ).toContainText('AMOUNT_MISMATCH');
    await expect(
      page.locator('[data-mc26-webhook-outcome="RECONCILIATION_REQUIRED"]'),
    ).toContainText('CURRENCY_MISMATCH');
    await expect(page.locator('[data-mc26-webhook-outcome="DUPLICATE_ABSORBED"]')).toContainText(
      'WEBHOOK_DUPLICATE',
    );
    await expect(page.locator('[data-mc26-webhook-order] li')).toHaveCount(5);
    // The test signature is explicitly not a security control.
    await expect(page.locator('[data-mc26-webhook-signature-warning]')).toContainText('FNV-1a');
    await expect(page.locator('[data-mc26-payments]')).toContainText(
      'FNV1A_TEST_ONLY_NON_CRYPTOGRAPHIC',
    );
  });

  test('@mc26 the invoice ceiling is DRAFT and LEGALLY_ISSUED is unreachable', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-invoice-state]')).toHaveCount(3);
    await expect(page.locator('[data-mc26-invoice-state="PREVIEW"]')).toHaveAttribute(
      'data-mc26-reachable',
      'true',
    );
    await expect(page.locator('[data-mc26-invoice-state="DRAFT"]')).toHaveAttribute(
      'data-mc26-reachable',
      'true',
    );
    await expect(page.locator('[data-mc26-invoice-state="LEGALLY_ISSUED"]')).toHaveAttribute(
      'data-mc26-reachable',
      'false',
    );
    const transitions = page.locator('[data-mc26-invoice-transition]');
    await expect(transitions).toHaveCount(1);
    await expect(transitions).toHaveAttribute('data-from', 'PREVIEW');
    await expect(transitions).toHaveAttribute('data-to', 'DRAFT');
    await expect(page.locator('[data-mc26-invoice-ceiling]')).toContainText('DRAFT');
    await expect(
      page.locator('[data-mc26-invoice-refusal][data-code="INVOICE_LEGAL_ISSUANCE_PROHIBITED"]'),
    ).toBeVisible();
  });

  test('@mc26 the subscription ceiling is a synthetic test entitlement', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-subscription-state]')).toHaveCount(4);
    await expect(
      page.locator('[data-mc26-subscription-state][data-mc26-reachable="false"]'),
    ).toHaveCount(0);
    await expect(page.locator('[data-mc26-subscription-transition]')).toHaveCount(3);
    await expect(page.locator('[data-mc26-subscription-unreachable]')).toContainText(
      'REAL_SUBSCRIPTION_ACTIVE',
    );
    await expect(page.locator('[data-mc26-subscription-unreachable]')).toContainText(
      'REAL_ENTITLEMENT_GRANTED',
    );
    for (const code of [
      'REAL_ENTITLEMENT_GRANT_PROHIBITED',
      'SUBSCRIPTION_ACTIVATION_UNAUTHORIZED',
      'REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED',
      'ILLEGAL_SUBSCRIPTION_TRANSITION',
    ]) {
      await expect(
        page.locator(`[data-mc26-subscription-refusal][data-code="${code}"]`),
      ).toBeVisible();
    }
    await expect(page.locator('[data-mc26-payments]')).toContainText('SYNTHETIC_TEST');
  });

  test('@mc26 invariant counters stay at zero and the external gates stay open', async ({
    page,
  }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-mc26-counter]')).toHaveCount(4);
    for (const counter of [
      'REAL_ORDERS_CREATED',
      'REAL_PAYMENTS_CAPTURED',
      'REAL_INVOICES_ISSUED',
      'REAL_SUBSCRIPTIONS_ACTIVATED',
    ]) {
      await expect(page.locator(`[data-mc26-counter="${counter}"]`)).toHaveText('0');
    }
    await expect(page.locator('[data-mc26-gate="GATE-PAYMENTS"]')).toContainText('BLOCKED');
    await expect(page.locator('[data-mc26-gate="COMMERCIAL_AVAILABILITY"]')).toContainText(
      'NOT_FOR_SALE',
    );
    await expect(page.locator('[data-mc26-gate="PRICE_APPROVED"]')).toContainText('NONE');
    await expect(page.locator('[data-mc26-gate]')).toHaveCount(12);
  });
});

test.describe('MC-26 payments @mc26 - no payment surface exists', () => {
  for (const pageConfig of PAGES) {
    test(`@mc26 no card/PAN field, form, button or payment link ${pageConfig.locale}`, async ({
      page,
    }) => {
      await page.goto(pageConfig.path, { waitUntil: 'networkidle' });
      await expect(page.locator('form, input, textarea, select')).toHaveCount(0);
      await expect(
        page.locator('[autocomplete^="cc-"], [name*="card" i], [data-card-field], [type="number"]'),
      ).toHaveCount(0);
      await expect(page.getByRole('button')).toHaveCount(0);
      await expect(
        page.locator('a[href*="checkout"], a[href*="payment"], a[href^="/pay"]'),
      ).toHaveCount(0);
      // The only link is the skip link, and it targets the in-page main region.
      await expect(page.locator('a')).toHaveCount(1);
      await expect(page.locator('a.skip')).toHaveAttribute('href', '#mc26-main');
    });
  }
});

test.describe('MC-26 payments @mc26 - accessibility and responsive', () => {
  for (const pageConfig of PAGES) {
    test(`@mc26 axe: no critical or serious violations ${pageConfig.locale}`, async ({ page }) => {
      await page.goto(pageConfig.path, { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (violation) => violation.impact === 'critical' || violation.impact === 'serious',
      );
      expect(
        serious.map((violation) => `${violation.id}: ${violation.help}`),
        `blocking axe violations on ${pageConfig.path}`,
      ).toEqual([]);
    });
  }

  test('@mc26 keyboard operation reaches the skip link and the matrices', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    const skip = page.locator('a.skip');
    await skip.focus();
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();

    const regions = page.locator('[data-mc26-table-region]');
    expect(await regions.count()).toBeGreaterThan(3);
    await regions.first().focus();
    await expect(regions.first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(regions.nth(1)).toBeFocused();
  });

  for (const viewport of VIEWPORTS) {
    test(`@mc26 no horizontal overflow at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test('@mc26 every matrix exposes a caption and scoped column headers', async ({ page }) => {
    await page.goto('/internal/catalog/payments', { waitUntil: 'networkidle' });
    const tables = page.locator('table.matrix');
    const count = await tables.count();
    expect(count).toBeGreaterThanOrEqual(10);
    for (let index = 0; index < count; index += 1) {
      const table = tables.nth(index);
      await expect(table.locator('caption')).toHaveCount(1);
      const headers = await table.locator('thead th[scope="col"]').count();
      expect(headers, `table ${index} has no column headers`).toBeGreaterThan(0);
    }
  });

  test('@mc26 both locales render real translated copy with no missing keys', async ({
    request,
  }) => {
    const esHtml = await (await request.get('/internal/catalog/payments')).text();
    const enHtml = await (await request.get('/en/internal/catalog/payments')).text();
    expect(esHtml).toContain('Máquina de estados de pago');
    expect(esHtml).toContain('Ciclo de vida de la factura');
    expect(enHtml).toContain('Payment state machine');
    expect(enHtml).toContain('Invoice lifecycle');
    expect(esHtml).not.toContain('Payment state machine');
    expect(enHtml).not.toContain('Máquina de estados de pago');
    // A missing translation would leak a content key into the rendered text.
    for (const html of [esHtml, enHtml]) {
      expect(html).not.toMatch(/paymentState[A-Z]|trigger[A-Z]|guard[A-Z]|eligibilityNoReasons/);
    }
  });
});
