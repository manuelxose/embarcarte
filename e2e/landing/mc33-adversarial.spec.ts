import { expect, test } from '@playwright/test';

test('stale motion is not presented as verified current data', async ({ page }) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toContainText(
    'Rumbo y velocidad admitidos con sesión sintética MC-32',
  );
  await expect(page.locator('mc33-nav')).toContainText('83°');
  const snapshot = await (await page.request.get('/__preview/mc33-snapshot')).json();
  snapshot.motion.data.heading.observedAt = '2025-12-31T00:00:00.000Z';
  await page.route('**/__preview/mc33-snapshot', (route) => route.fulfill({ json: snapshot }));
  const response = page.waitForResponse('**/__preview/mc33-snapshot');
  await page.locator('[data-scenario]').selectOption('NETWORK_RECOVERY');
  await response;
  await page.waitForTimeout(200);
  await expect(page.locator('main')).toContainText('rumbo y velocidad MC-32 no disponibles');
  await expect(page.locator('mc33-nav')).not.toContainText('83°');
  await expect(page.locator('mc33-nav')).not.toContainText('5.4 kn');
});

test('a late refresh cannot undo a later GNSS loss', async ({ page }) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived!: () => void;
  const requested = new Promise<void>((resolve) => {
    arrived = resolve;
  });
  await page.route('**/__preview/mc33-snapshot', async (route) => {
    arrived();
    await gate;
    await route.continue();
  });
  await page.locator('[data-scenario]').selectOption('NETWORK_RECOVERY');
  await requested;
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  const response = page.waitForResponse('**/__preview/mc33-snapshot');
  release();
  await response;
  await expect(page.locator('mc33-nav')).toContainText('Posición no disponible');
  await expect(page.locator('[data-scenario]')).toHaveValue('GNSS_LOSS');
});

test('invalid cross-product snapshots preserve accepted data and valid snapshots recover', async ({
  page,
}) => {
  await page.goto('/internal/demo');
  await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
  for (const mutate of [
    (snapshot: any) => {
      snapshot.ais.session = 'wrong-session';
    },
    (snapshot: any) => {
      snapshot.ais.data.latitude = 100;
    },
    (snapshot: any) => {
      snapshot.ais.version = 2;
    },
    (snapshot: any) => {
      snapshot.weather.data.periods[0].unit = 'mph';
    },
  ]) {
    const snapshot = await (await page.request.get('/__preview/mc33-snapshot')).json();
    mutate(snapshot);
    await page.route('**/__preview/mc33-snapshot', (route) => route.fulfill({ json: snapshot }));
    const rejected = page.waitForResponse('**/__preview/mc33-snapshot');
    await page.locator('[data-scenario]').selectOption('NETWORK_RECOVERY');
    await rejected;
    await page.locator('[data-module="ais"]').click();
    await expect(page.locator('[data-target-id="SIM-101"]')).toContainText('Dato antiguo');
    await page.unroute('**/__preview/mc33-snapshot');
    await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
    await expect(page.locator('[data-target-id="SIM-101"]')).toContainText('Actual');
  }
});
