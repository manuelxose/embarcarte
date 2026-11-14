import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 390, 768, 1440]) {
  test(`integrated modules are responsive and accessible at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/internal/demo');
    await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
    for (const module of ['nav', 'ais', 'weather']) {
      await page.locator(`[data-module="${module}"]`).click();
      await expect(page.locator(`mc33-${module}`)).toBeVisible();
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      await expect(page.locator('main')).toContainText('DEMO-VESSEL-01');
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map(
            (el) =>
              `${el.tagName}.${el.className} ${el.textContent?.trim()} ${el.getBoundingClientRect().right} parentrect=${JSON.stringify(el.parentElement?.getBoundingClientRect())} style=${el.parentElement ? getComputedStyle(el.parentElement).cssText : ''}`,
          )
          .slice(0, 8),
      );
      expect(overflow).toEqual([]);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(results.violations.map((item) => item.id)).toEqual([]);
      await page.screenshot({
        path: testInfo.outputPath(`${module}-${width}.png`),
        fullPage: true,
      });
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
  const response = page.waitForResponse('**/__preview/mc33-snapshot');
  await page.goto('/internal/demo');
  expect((await response).status()).toBe(200);
  await expect(page.locator('main')).toContainText(
    'Rumbo y velocidad admitidos con sesión sintética MC-32',
  );
  await expect(page.locator('mc33-nav')).toContainText('83°');
  await expect(page.locator('mc33-nav')).toContainText('5.4 kn');
});

test('unavailable MC-32 boundary does not invent motion data', async ({ page }) => {
  await page.route('**/__preview/mc33-snapshot', (route) =>
    route.fulfill({ status: 503, body: '{}' }),
  );
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toContainText('rumbo y velocidad MC-32 no disponibles');
  await expect(page.locator('mc33-nav')).toHaveCount(0);
});

test('keyboard can navigate product modules and operate the forecast timeline', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
  await page.locator('[data-module="weather"]').focus();
  await page.keyboard.press('Enter');
  const weather = page.getByTestId('weather-panel');
  await expect(weather).toBeVisible();
  await weather.getByRole('button', { name: 'Periodo siguiente' }).focus();
  await page.keyboard.press('Space');
  await expect(weather.getByText('2 / 4')).toBeVisible();
  await page.locator('[data-module="ais"]').focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-target-id="SIM-101"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-target-id="SIM-101"]')).toHaveAttribute('aria-pressed', 'true');
});

test('complete vessel journey joins route, traffic, forecast and failure recovery', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
  const nav = page.locator('mc33-nav');
  await nav.locator('[name="waypoint-name"]').fill('Ruta demo');
  await nav.locator('[name="waypoint-lat"]').fill('42.25');
  await nav.locator('[name="waypoint-lon"]').fill('-8.71');
  await nav.getByRole('button', { name: 'Añadir a la ruta' }).click();
  await nav.getByRole('button', { name: 'Guardar ruta' }).click();
  await page.locator('[data-module="ais"]').click();
  await page.locator('[data-target-id="SIM-101"]').click();
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('SIM-101');
  await expect(nav).toContainText('Ruta demo');
  await page.locator('[data-module="weather"]').click();
  await page
    .getByTestId('weather-panel')
    .getByRole('button', { name: 'Periodo siguiente' })
    .click();
  await expect(page.getByTestId('weather-panel')).toContainText('2 / 4');
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('Posición no disponible');
  await page.locator('[data-scenario]').selectOption('AIS_STALE');
  await page.locator('[data-module="ais"]').click();
  await expect(page.locator('[data-target-id="SIM-101"]')).toContainText('Dato antiguo');
  await page.locator('[data-scenario]').selectOption('WEATHER_EXPIRED');
  await page.locator('[data-module="weather"]').click();
  await expect(page.getByTestId('weather-panel')).toContainText('Caducada');
  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await expect(page.getByTestId('weather-panel')).toContainText('Simulación actual');
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('Actual · simulación');
  await expect(nav).toContainText('Ruta demo');
});
