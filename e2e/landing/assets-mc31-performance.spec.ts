import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`MC-31 preview measurements at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      const metrics = { lcp: 0, cls: 0 };
      (window as typeof window & { mc31Metrics: typeof metrics }).mc31Metrics = metrics;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) metrics.lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) metrics.cls += shift.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/internal/assets', { waitUntil: 'networkidle' });
    const result = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      return {
        ...(window as typeof window & { mc31Metrics: { lcp: number; cls: number } }).mc31Metrics,
        count: resources.length,
        transferBytes: resources.reduce((sum, resource) => sum + resource.transferSize, 0),
        assetCount: resources.filter((resource) => resource.name.includes('/mc29-assets/')).length,
      };
    });
    console.log(`MC31_PERFORMANCE width=${width} ${JSON.stringify(result)}`);
    expect(result.lcp).toBeGreaterThan(0);
    expect(result.assetCount).toBe(15);
  });
}
