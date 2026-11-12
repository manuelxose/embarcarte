import { expect, test } from '@playwright/test';

test('AIS target details show stale and lost states and recover', async ({ page }) => {
  await page.goto('/internal/demo');
  await page.locator('[data-module="ais"]').click();

  const ais = page.locator('[data-mc33-ais]');
  await expect(ais).toBeVisible();
  const target = ais.locator('[data-target-id]').first();
  await expect(target).toBeVisible();
  const id = await target.getAttribute('data-target-id');
  expect(id).toBeTruthy();
  await target.click();
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  await expect(ais.locator('dl')).toContainText(id!);
  await expect(ais).toContainText('Solo recepción');

  await page.locator('[data-scenario]').selectOption('AIS_STALE');
  await expect(target).toContainText('Dato antiguo');
  await expect(ais.locator('dl')).toContainText('Dato antiguo');

  await page.locator('[data-scenario]').selectOption('AIS_TARGET_LOST');
  await expect(target).toContainText('Objetivo perdido');
  await expect(ais.locator('dl')).toContainText('Objetivo perdido');

  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await expect(target).toContainText('Actual');
  await expect(ais.locator('dl')).toContainText('Actual');
});
