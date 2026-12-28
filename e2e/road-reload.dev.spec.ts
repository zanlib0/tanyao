/**
 * A reload of the road keeps its place. On the development server only: the built site
 * draws too late for the browser to put the position back.
 */
import { expect, test } from '@playwright/test';

test('a reload of the road keeps where it was scrolled to', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const scrolled = () => page.evaluate(() => window.scrollY);
  const reload = async () => {
    await page.evaluate(() => window.scrollTo(0, 500));
    // The browser notes the position a moment after a scroll.
    await page.waitForTimeout(500);
    await page.reload();
    await expect.poll(scrolled).toBe(500);
  };
  await page.goto('./');
  await reload();
  // Also after coming back from a page.
  await page.getByRole('button', { name: 'Fu', exact: true }).click();
  await page.getByRole('button', { name: 'Levels', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Fu', exact: true })).toBeInViewport({ ratio: 1 });
  await reload();
});
