import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 390, 768, 1440]) {
  test(`internal assets render at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto('/internal/assets', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toContain('noindex');
    await expect(page.locator('article')).toHaveCount(15);
    await expect(
      page.locator('article').filter({ hasText: 'User visual acceptance recorded' }),
    ).toHaveCount(9);
    await expect(
      page.locator('article').filter({ hasText: 'Visual and technical acceptance pending' }),
    ).toHaveCount(3);
    const described = page.locator('article img[aria-describedby]');
    await expect(described).toHaveCount(9);
    for (const img of await described.all()) {
      const id = await img.getAttribute('aria-describedby');
      const description = page.locator(`[id="${id}"]`);
      await expect(description.locator('[lang="es"]')).not.toBeEmpty();
      await expect(description.locator('[lang="en"]')).not.toBeEmpty();
    }
    expect(
      await page
        .locator('img')
        .evaluateAll(
          (images: HTMLImageElement[]) =>
            images.filter((image) => !image.complete || image.naturalWidth === 0).length,
        ),
    ).toBe(0);
    expect(
      await page.locator('article img').evaluateAll((images: HTMLImageElement[]) =>
        images.every((image) => {
          const [width, height] = getComputedStyle(image).aspectRatio.split(' / ').map(Number);
          return Math.abs(width / height - image.naturalWidth / image.naturalHeight) < 0.005;
        }),
      ),
    ).toBeTruthy();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
    if (width < 640) {
      const widths = await page
        .locator('article dd')
        .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().width));
      expect(Math.min(...widths)).toBeGreaterThan(200);
    }
    await page.screenshot({ path: testInfo.outputPath(`assets-${width}.png`), fullPage: true });
    const violations = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
      .violations;
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    console.log(
      `width=${width} navigationMs=${await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0].duration))}`,
    );
  });
}
