import { expect, test } from '@playwright/test';

test('shared simulated measurement reaches DISPLAY and WATCH', async ({ page }) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('6');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel').getByText('6 m/s', { exact: true })).toBeVisible();
  await page.locator('[data-module="watch"]').click();
  await expect(page.getByText('Última medición monitorizada: 6 m/s')).toBeVisible();
  await expect(page.locator('[data-delivery="pending"][data-acknowledged="false"]')).toBeVisible();
  await page.getByRole('button', { name: 'Reconocer' }).click();
  await expect(page.locator('[data-delivery="pending"][data-acknowledged="true"]')).toBeVisible();
});
