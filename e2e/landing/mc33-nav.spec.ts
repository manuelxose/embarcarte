import { expect, test } from '@playwright/test';

test('NAV route persists and recovers from GNSS loss, including offline', async ({
  page,
  context,
}) => {
  await page.goto('/internal/demo');
  await page.locator('[data-module="nav"]').click();
  const nav = page.locator('mc33-nav');
  await expect(nav.getByText(/Actual · simulación|Current · simulation/)).toBeVisible();
  await nav.locator('[name="waypoint-name"]').fill('Invalid');
  await nav.locator('[name="waypoint-lat"]').fill('91');
  await nav.locator('[name="waypoint-lon"]').fill('-8.71');
  await nav.getByRole('button', { name: /Añadir a la ruta|Add to route/ }).click();
  await expect(nav.getByRole('alert')).toBeVisible();
  await expect(nav.locator('li').filter({ hasText: 'Invalid' })).toHaveCount(0);
  await nav.locator('[name="waypoint-name"]').fill('Punto demo');
  await nav.locator('[name="waypoint-lat"]').fill('42.25');
  await nav.locator('[name="waypoint-lon"]').fill('-8.71');
  await nav.getByRole('button', { name: /Añadir a la ruta|Add to route/ }).click();
  await nav.getByRole('button', { name: /Guardar ruta|Save route/ }).click();
  await page.reload();
  await page.locator('[data-module="nav"]').click();
  await expect(nav.locator('li').filter({ hasText: 'Punto demo' })).toBeVisible();
  await nav.getByRole('button', { name: /Editar Punto demo|Edit Punto demo/ }).click();
  await expect(nav.locator('[name="waypoint-name"]')).toHaveValue('Punto demo');
  await nav.locator('[name="waypoint-name"]').fill('Punto editado');
  await nav.getByRole('button', { name: /Guardar punto|Save waypoint/ }).click();
  await expect(nav.locator('li').filter({ hasText: 'Punto editado' })).toBeVisible();
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  await expect(nav.getByText(/Posición no disponible|Position unavailable/)).toBeVisible();
  await page.locator('[data-scenario]').selectOption('GNSS_RECOVERY');
  await expect(nav.getByText(/Actual · simulación|Current · simulation/)).toBeVisible();
  await context.setOffline(true);
  await page.locator('[data-scenario]').selectOption('OFFLINE_MODE');
  await expect(nav.getByText(/sin conexión \/ caché|offline \/ cached/)).toBeVisible();
  await nav.getByRole('button', { name: /Guardar ruta|Save route/ }).click();
  await context.setOffline(false);
  await page.locator('[data-scenario]').selectOption('NETWORK_RECOVERY');
  await nav.getByRole('button', { name: /Eliminar Punto editado|Remove Punto editado/ }).click();
  await expect(nav.locator('li').filter({ hasText: 'Punto editado' })).toHaveCount(0);
});
