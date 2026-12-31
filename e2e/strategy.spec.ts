/** The optional strategy page, a concise primer after the Riichi level. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page) => page.getByRole('heading', { name: 'Strategy', level: 1 });

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const width of [360, 1280]) {
  test(`fits the column, with every row of tiles level and unbroken, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/strategy');
    const faults = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      const edges = main.getBoundingClientRect();
      const { paddingLeft, paddingRight } = getComputedStyle(main);
      const out = [...main.querySelectorAll('*')].filter((element) => {
        const { left, right } = element.getBoundingClientRect();
        return (
          !element.closest('.visually-hidden') &&
          (left < edges.left + parseFloat(paddingLeft) - 0.5 || right > edges.right - parseFloat(paddingRight) + 0.5)
        );
      });
      const uneven = [...main.querySelectorAll('.hand-row, .group, .strategy-tiles')].filter(
        (row) => new Set([...row.querySelectorAll('.tile')].map((tile) => Math.round(tile.getBoundingClientRect().bottom))).size > 1,
      );
      return {
        scrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        out: out.map((element) => element.outerHTML.slice(0, 80)),
        uneven: uneven.map((element) => element.outerHTML.slice(0, 80)),
      };
    });
    expect(faults).toEqual({ scrolls: false, out: [], uneven: [] });
  });
}

test('by keyboard: from the road to the page, onward link, and back', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Strategy: optional').press('Enter');
  await expect(heading(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Riichi Book 1' })).toBeFocused();
  await page.goBack();
  await expect(button(page, 'Strategy: optional')).toBeFocused();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Strategy: optional').tap();
  await expect(heading(page)).toBeVisible();
});
