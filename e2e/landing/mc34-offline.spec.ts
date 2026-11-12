import { expect, test } from '@playwright/test';

test('offline reload keeps the display preference and shows WATCH disconnected until recovery', async ({
  page,
  context,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-offline-ready', 'true');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="display"]').click();
  const display = page.getByTestId('display-panel');
  await display.getByRole('button', { name: 'Vista compacta' }).click();
  await display.getByLabel('Información').selectOption('sensors');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  await page.locator('[data-module="display"]').click();
  await expect(display).toHaveClass(/compact/);
  await expect(display.getByLabel('Información')).toHaveValue('sensors');
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo [data-state="unavailable"]')).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator('mc34-demo [data-state="current"]')).toBeVisible();
});
