import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`MC34 instruments remain usable at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/internal/demo');
    await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
    for (const module of ['hub', 'sense', 'display', 'watch']) {
      await page.locator(`[data-module="${module}"]`).click();
      await expect(page.locator(`[data-module="${module}"]`)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${module} overflows at ${width}px`).toBeLessThanOrEqual(1);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, `${module} accessibility at ${width}px`).toEqual([]);
      await page.screenshot({
        path: testInfo.outputPath(`${module}-${width}.png`),
        fullPage: true,
      });
    }
  });
}

test('module navigation is keyboard operable in both languages', async ({ page }) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  const hub = page.locator('[data-module="hub"]');
  await hub.focus();
  await page.keyboard.press('Enter');
  await expect(hub).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-module="sense"]')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-module="sense"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByLabel('Simulated speed (m/s)')).toBeVisible();
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByLabel('Velocidad simulada (m/s)')).toBeVisible();
});
