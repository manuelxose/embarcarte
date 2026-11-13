import { expect, test } from '@playwright/test';

test('vessel journey transfers measurements, degrades and recovers, and delivers a simulated alert', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(page.locator('#mc35-org')).toBeVisible();
  await page.locator('[data-module="hub"]').click();
  await expect(page.locator('mc34-demo')).toContainText('SIM-SENSE');
  await expect(page.locator('mc34-demo')).toContainText('Aceptadas / rechazadas: 1 / 0');

  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('6');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="hub"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Aceptadas / rechazadas: 2 / 0');
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('6 m/s');
  await page.locator('[data-module="nav"]').click();
  await expect(page.locator('main')).toContainText('DEMO-VESSEL-01');
  await expect(page.locator('mc33-nav')).toBeVisible();
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Última medición monitorizada: 6 m/s');
  await page.getByRole('button', { name: 'Reconocer' }).click();
  await page.getByRole('button', { name: 'Simular fallo de entrega' }).click();
  await expect(page.locator('mc34-demo [data-delivery="failed"]')).toBeVisible();
  await page.getByRole('button', { name: 'Desconectar monitor' }).click();
  await expect(page.locator('mc34-demo [data-state="unavailable"]')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar monitor' }).click();
  await page.getByRole('button', { name: 'Reintentar entrega local' }).click();
  await expect(page.locator('mc34-demo [data-delivery="delivered"]')).toBeVisible();

  await page.locator('[data-module="hub"]').click();
  await page.getByRole('button', { name: 'Desconectar fuente' }).click();
  await expect(page.locator('mc34-demo [data-state="disconnected"]')).toBeVisible();
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo [data-state="unavailable"]')).toBeVisible();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).not.toContainText('6 m/s');
  await page.locator('[data-module="hub"]').click();
  await page.getByRole('button', { name: 'Conectar fuente' }).click();
  await page.getByRole('button', { name: 'Desconectar HUB' }).click();
  await expect(page.locator('mc34-demo [data-state="disconnected"]')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar HUB' }).click();
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('3');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('3 m/s');
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Última medición monitorizada: 3 m/s');
});
