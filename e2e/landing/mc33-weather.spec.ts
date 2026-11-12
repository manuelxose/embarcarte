import { expect, test } from '@playwright/test';

test('weather timeline, expiry, unavailability and recovery', async ({ page }) => {
  await page.goto('/internal/demo');
  await page.locator('[data-module="weather"]').click();
  const weather = page.getByTestId('weather-panel');
  await expect(weather.getByText('Previsión simulada')).toBeVisible();
  await expect(weather.getByText('Simulación actual')).toBeVisible();
  await expect(weather.getByText('1 / 4')).toBeVisible();
  await weather.getByRole('button', { name: 'Periodo siguiente' }).click();
  await expect(weather.getByText('2 / 4')).toBeVisible();
  await weather.getByRole('button', { name: 'Periodo anterior' }).click();
  await expect(weather.getByText('1 / 4')).toBeVisible();
  await page.locator('[data-scenario]').selectOption('WEATHER_EXPIRED');
  await expect(weather.getByText('Caducada')).toBeVisible();
  await page.locator('[data-scenario]').selectOption('WEATHER_UNAVAILABLE');
  await expect(weather.getByText('No hay una previsión disponible para esta área.')).toBeVisible();
  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await expect(weather.getByText('Simulación actual')).toBeVisible();
  await expect(weather.getByText('Viento', { exact: true })).toBeVisible();
});
