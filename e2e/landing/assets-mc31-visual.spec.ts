import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`MC-31 internal concepts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:4302'
        ? route.continue()
        : route.abort(),
    );
    await page.goto('/internal/assets', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    for (const id of ['mc31-refit', 'mc31-workflow', 'mc31-campaign']) {
      const section = page.locator(`#${id}`);
      await expect(section.locator('img')).toHaveJSProperty('complete', true);
      expect(
        await section.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth),
      ).toBeGreaterThan(0);
      await expect(section).toHaveScreenshot(`${id}-${width}.png`, {
        animations: 'disabled',
        maxDiffPixels: 0,
      });
    }
    for (const id of [
      'MR29-COR-001',
      'MR29-ECO-001',
      'MR30-NAV-001',
      'MR30-HUB-001',
      'MR30-SENSE-001',
      'MR30-WATCH-001',
      'MR30-WEATHER-001',
      'MR30-DISPLAY-001',
      'MR30-AIS-001',
      'MR30-PILOT-001',
      'MR30-FLEET-001',
    ]) {
      const article = page.locator('article').filter({ has: page.locator('h2', { hasText: id }) });
      await expect(article).toHaveScreenshot(`${id}-${width}.png`, {
        animations: 'disabled',
        maxDiffPixels: 0,
      });
    }
  });
}

test('missing concept asset retains an accessible description', async ({ page }) => {
  await page.route('**/mc31-sailing-refit-concept.svg', (route) => route.fulfill({ status: 404 }));
  await page.goto('/internal/assets');
  const image = page.locator('#mc31-refit img');
  await expect(image).toHaveAttribute('alt', /conexiones sin verificar/);
  await expect(page.locator('#mc31-refit ul')).toBeVisible();
});

test('visual snapshot detects a changed concept label', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/internal/assets', { waitUntil: 'networkidle' });
  const section = page.locator('#mc31-refit');
  await expect(section).toHaveScreenshot('mc31-refit-320.png', {
    animations: 'disabled',
    maxDiffPixels: 0,
  });
  await section.locator('strong').evaluate((element) => {
    element.textContent = 'CERTIFIED';
  });
  await expect(
    expect(section).toHaveScreenshot('mc31-refit-320.png', {
      animations: 'disabled',
      maxDiffPixels: 0,
      timeout: 1000,
    }),
  ).rejects.toThrow();
  await section.locator('strong').evaluate((element) => {
    element.textContent = 'CONCEPTO / CONCEPT';
  });
  await expect(section).toHaveScreenshot('mc31-refit-320.png', {
    animations: 'disabled',
    maxDiffPixels: 0,
  });
});
