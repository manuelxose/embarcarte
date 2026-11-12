import { expect, test } from '@playwright/test';

test('DISPLAY views, preference, connection and language', async ({ page }) => {
  await page.goto('/internal/demo');
  await page.locator('[data-module="display"]').click();
  const display = page.getByTestId('display-panel');
  await expect(display.getByRole('heading', { name: 'Instrumentos a bordo' })).toBeVisible();
  await expect(display.getByText('DEMO-VESSEL-01')).toBeVisible();
  await display.getByLabel('Información').selectOption('sensors');
  await expect(display.getByRole('heading', { name: 'Navegación' })).toBeHidden();
  await expect(display.getByRole('heading', { name: 'Sensores' })).toBeVisible();
  await display.getByRole('button', { name: 'Vista compacta' }).click();
  await expect(display).toHaveClass(/compact/);
  await page.reload();
  await page.locator('[data-module="display"]').click();
  await expect(display).toHaveClass(/compact/);
  await expect(display.getByLabel('Información')).toHaveValue('sensors');
  await display.getByRole('button', { name: 'Desconectar HUB' }).click();
  await expect(
    display.getByText('Datos no disponibles mientras DISPLAY está desconectado.'),
  ).toBeVisible();
  await expect(display.getByText('HUB desconectado')).toBeVisible();
  await display.getByRole('button', { name: 'Restablecer conexión' }).click();
  await expect(display.getByText('HUB conectado')).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(display.getByRole('heading', { name: 'Onboard instruments' })).toBeVisible();
  await expect(display.getByLabel('Information')).toHaveValue('sensors');
});
