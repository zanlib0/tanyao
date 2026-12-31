/** "Scoring a hand": navigation and layout. */
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('./scoring');
});

test('leads on to Counting han', async ({ page }) => {
  await page.getByRole('button', { name: 'Next Counting han', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Counting han' })).toBeVisible();
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the hand is in one row and the title fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const tops = await page
      .locator('.reveal .tile:not(.tile--winning)')
      .evaluateAll((all) => all.map((tile) => Math.round(tile.getBoundingClientRect().bottom)));
    expect(new Set(tops).size).toBe(1);
    const title = page.getByRole('heading', { level: 1 });
    await expect(title.locator('span')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
