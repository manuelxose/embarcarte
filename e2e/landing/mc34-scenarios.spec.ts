import { expect, test } from '@playwright/test';

test('deterministic failure scenarios and recovery are visible across instruments', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="hub"]').click();
  const scenario = page.getByLabel('Escenario de instrumentos');
  const state = page.locator('mc34-demo [data-state]');
  for (const [name, expected] of [
    ['NORMAL_OPERATION', 'normal'],
    ['HUB_DISCONNECTED', 'disconnected'],
    ['HUB_RECOVERY', 'normal'],
    ['SENSOR_DISCONNECTED', 'disconnected'],
    ['SENSOR_INVALID', 'invalid'],
    ['SENSOR_STALE', 'stale'],
    ['SENSOR_RECOVERY', 'normal'],
    ['UNAUTHORIZED_SOURCE', 'invalid'],
    ['INVALID_CAPABILITY', 'invalid'],
    ['CONTRACT_INCOMPATIBLE', 'invalid'],
  ]) {
    await scenario.selectOption(name);
    await expect(state, name).toHaveAttribute('data-state', expected);
  }
  await scenario.selectOption('NORMAL_OPERATION');
  await page.locator('[data-module="display"]').click();
  await scenario.selectOption('DISPLAY_CONNECTION_LOST');
  await expect(page.getByTestId('display-panel')).toContainText('HUB desconectado');
  await scenario.selectOption('DISPLAY_RECOVERY');
  await expect(page.getByTestId('display-panel')).toContainText('HUB conectado');
  await page.locator('[data-module="watch"]').click();
  await scenario.selectOption('WATCH_ALERT_TRIGGERED');
  await expect(page.locator('[data-delivery="pending"][data-acknowledged="false"]')).toBeVisible();
  await scenario.selectOption('WATCH_ALERT_ACKNOWLEDGED');
  await expect(page.locator('[data-delivery="pending"][data-acknowledged="true"]')).toBeVisible();
  await scenario.selectOption('WATCH_NETWORK_LOSS');
  await expect(state).toHaveAttribute('data-state', 'unavailable');
  await scenario.selectOption('WATCH_NOTIFICATION_FAILED');
  await expect(page.locator('[data-delivery="failed"]')).toBeVisible();
  await scenario.selectOption('WATCH_RECOVERY');
  await expect(page.locator('[data-delivery="delivered"]')).toBeVisible();
  await expect(state).toHaveAttribute('data-state', 'current');
});
