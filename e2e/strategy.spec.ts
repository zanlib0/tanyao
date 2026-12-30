/** The optional strategy page, the last stop on the road. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });
const heading = (page: Page) => page.getByRole('heading', { name: 'Strategy', level: 1 });

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('building a hand, Riichi, calling, defence and push or fold', async ({ page }) => {
  await page.goto('/strategy');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Building a hand',
    'Riichi',
    'Calling',
    'Defence',
    'Push or fold',
  ]);
  const building = section(page, 'Building a hand');
  await expect(building.getByRole('heading', { level: 3 })).toHaveText([
    'The five blocks method',
    'Shapes to keep',
    'Loose tiles to keep',
    'Pairs',
  ]);
  await expect(building.locator('ol').first().locator('strong')).toHaveText([
    'Two-sided.',
    'Two pairs.',
    'Gap.',
    'Edge.',
  ]);
  await expect(building.locator('ol').nth(1).locator('strong')).toHaveText([
    '3 to 7',
    '2 and 8',
    '1 and 9',
    'Honours of no use to you',
  ]);
  await expect(building).toContainText('a sequence when you draw a 5, or a two-sided wait when you draw a 7.');
  await expect(building).toContainText('One pair: 16 useful tiles');
  await expect(building).toContainText('Two pairs: 20 useful tiles');
  await expect(building).toContainText('Three pairs: 14 useful tiles');
  await expect(section(page, 'Riichi')).toContainText('Usually declare it');
  await expect(section(page, 'Calling')).toContainText('Know your yaku first');
  const defence = section(page, 'Defence');
  await expect(defence).toContainText('their own discards safe from them');
  await expect(defence).toContainText('suji');
  await expect(defence).toContainText('Note that suji does not guarantee safety');
  await expect(defence).toContainText('this does not guarantee safety: an opponent might still be waiting for a pair or a single tile.');
  await expect(section(page, 'Push or fold')).toContainText('fold');
  // The sources are on the credits page.
  await expect(page.locator('main').getByRole('link')).toHaveCount(0);
  // Nothing follows it.
  await expect(page.locator('.next-stop')).toHaveCount(0);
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
      const uneven = [...main.querySelectorAll('.hand-row, .group')].filter(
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

test('by keyboard: from the road to the page and back', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Strategy: optional').press('Enter');
  await expect(heading(page)).toBeFocused();
  await page.goBack();
  await expect(button(page, 'Strategy: optional')).toBeFocused();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Strategy: optional').tap();
  await expect(heading(page)).toBeVisible();
});
