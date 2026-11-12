import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 390, 768, 1440]) {
  test(`integrated modules are responsive and accessible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/internal/demo');
    for (const module of ['nav', 'ais', 'weather']) {
      await page.locator(`[data-module="${module}"]`).click();
      await expect(page.locator('main')).toContainText('DEMO-VESSEL-01');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(results.violations.map((item) => item.id)).toEqual([]);
      await page.screenshot({ path: `test-results/mc33-${width}-${module}.png`, fullPage: true });
    }
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByText('Simulated instruments')).toBeVisible();
    await expect(page.getByText('Synthetic data. Not for navigation.')).toBeVisible();
  });
}

test('selected traffic remains in the shared navigation context', async ({ page }) => {
  await page.goto('/internal/demo');
  await page.locator('[data-module="ais"]').click();
  await page.locator('[data-target-id="SIM-101"]').click();
  await page.locator('[data-module="nav"]').click();
  await expect(page.locator('mc33-nav')).toContainText('SIM-101');
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  await expect(page.locator('mc33-nav')).toContainText('Posición no disponible');
  await page.locator('[data-scenario]').selectOption('AIS_STALE');
  await page.locator('[data-module="ais"]').click();
  await expect(page.locator('[data-target-id="SIM-101"]')).toContainText('Dato antiguo');
  await page.locator('[data-scenario]').selectOption('WEATHER_EXPIRED');
  await page.locator('[data-module="weather"]').click();
  await expect(page.getByTestId('weather-panel')).toContainText('Caducada');
  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await expect(page.getByTestId('weather-panel')).toContainText('Simulación actual');
});

test('NAV displays only motion accepted by the local MC-32 boundary', async ({ page }) => {
  const response = page.waitForResponse('**/__preview/mc33-motion');
  await page.goto('/internal/demo');
  expect((await response).status()).toBe(200);
  await expect(page.locator('main')).toContainText(
    'Rumbo y velocidad admitidos con sesión sintética MC-32',
  );
  await expect(page.locator('mc33-nav')).toContainText('83°');
  await expect(page.locator('mc33-nav')).toContainText('5.4 kn');
});

test('unavailable MC-32 boundary does not invent motion data', async ({ page }) => {
  await page.route('**/__preview/mc33-motion', (route) =>
    route.fulfill({ status: 503, body: '{}' }),
  );
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toContainText('rumbo y velocidad MC-32 no disponibles');
  await expect(page.locator('mc33-nav')).not.toContainText('83°');
  await expect(page.locator('mc33-nav')).not.toContainText('5.4 kn');
});
