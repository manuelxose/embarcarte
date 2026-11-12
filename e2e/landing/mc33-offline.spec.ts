import { expect, test } from '@playwright/test';

test('a previously visited demo starts offline with saved route and reconnects', async ({
  page,
  context,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-offline-ready', 'true');
  const nav = page.locator('mc33-nav');
  await nav.locator('[name="waypoint-name"]').fill('Offline waypoint');
  await nav.locator('[name="waypoint-lat"]').fill('42.25');
  await nav.locator('[name="waypoint-lon"]').fill('-8.71');
  await nav.getByRole('button', { name: /Añadir a la ruta|Add to route/ }).click();
  await nav.getByRole('button', { name: /Guardar ruta|Save route/ }).click();
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return keys.flat().map((request) => new URL(request.url).pathname);
  });
  expect(cached).toContain('/internal/demo');
  expect(cached.some((path) => path.startsWith('/__preview/'))).toBe(false);
  expect(cached.some((path) => path.startsWith('/internal/catalog/'))).toBe(false);

  await context.setOffline(true);
  await page.reload();
  await expect(nav.locator('li').filter({ hasText: 'Offline waypoint' })).toBeVisible();
  await expect(page.locator('[data-scenario]')).toHaveValue('OFFLINE_MODE');
  await expect(nav.getByText(/sin conexión \/ caché|offline \/ cached/)).toBeVisible();
  await page.locator('[data-module="ais"]').click();
  await expect(page.locator('[data-target-id="SIM-101"]')).toContainText(/Dato antiguo|Stale/);
  await page.locator('[data-module="weather"]').click();
  await expect(page.getByTestId('weather-panel')).toContainText(/Caducada|Stale|Expired/);

  await context.setOffline(false);
  await expect(page.locator('[data-scenario]')).toHaveValue('NETWORK_RECOVERY');
  await expect(page.getByTestId('weather-panel')).toContainText(
    /Simulación actual|Current simulation/,
  );
});
