import { expect, test } from '@playwright/test';

test('cross-vessel simulated observation is rejected without changing the live display', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(page.locator('#mc35-org')).toBeVisible();
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('4');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="hub"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Aceptadas / rechazadas: 2 / 0');
  await page.getByRole('button', { name: 'Comprobar aislamiento simulado' }).click();
  await expect(page.getByTestId('isolation-result')).toContainText(
    'Observación entre embarcaciones rechazada; estados intactos.',
  );
  await expect(page.locator('mc34-demo')).toContainText('Aceptadas / rechazadas: 2 / 0');
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('4 m/s');
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('3');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('3 m/s');
});
