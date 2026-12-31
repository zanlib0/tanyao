/** The optional strategy page, a concise primer after the Riichi level. */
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

test('covers the primer topics with crisp explanations, defence visuals and onward link', async ({ page }) => {
  await page.goto('/strategy');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Building a hand',
    'Riichi',
    'Calling',
    'Defence',
    'Push or fold',
    'Going further',
  ]);

  const building = section(page, 'Building a hand');
  await expect(building.getByRole('heading', { level: 3 })).toHaveText([
    'The five blocks method',
    'Shapes to keep',
    'Loose tiles to keep',
    'Pairs',
  ]);
  await expect(building).toContainText('sixth block');
  await expect(building).toContainText('8-9 edge block');
  await expect(building).toContainText('4-6 gap block');
  await expect(building.locator('ol').first().locator('strong')).toHaveText([
    'Two-sided.',
    'Gap.',
    'Edge.',
  ]);
  await expect(building.locator('ol').nth(1).locator('strong')).toHaveText([
    '3 to 7',
    '2 and 8',
    '1 and 9',
    'Honours of no use to you',
  ]);
  await expect(building).toContainText('Two pairs');
  await expect(building).toContainText('One pair: 16 useful tiles');
  await expect(building).toContainText('Two pairs: 20 useful tiles');
  await expect(building).toContainText('Three pairs: 14 useful tiles');
  await expect(building).toContainText('only pair');

  const riichi = section(page, 'Riichi');
  await expect(riichi).toContainText('damaten');
  await expect(riichi).toContainText('All Simples and Pinfu');

  const calling = section(page, 'Calling');
  await expect(calling).toContainText('give up riichi and uradora');
  await expect(calling).toContainText('fewer tiles in your hand to fold with');
  await expect(calling).toContainText('Dragon Triplet');

  const defence = section(page, 'Defence');
  await expect(defence).toContainText('1-4-7');
  await expect(defence).toContainText('2-5-8');
  await expect(defence).toContainText('3-6-9');
  await expect(defence).toContainText('one-way trap');
  await expect(defence).toContainText('both outer numbers');
  await expect(defence).toContainText('2s or 8s');
  await expect(defence).toContainText('3s or 7s');
  await expect(defence).toContainText('Suji never guarantees safety');
  await expect(defence).toContainText('walls do not guarantee safety');

  const pushOrFold = section(page, 'Push or fold');
  await expect(pushOrFold).toContainText('Half Flush');
  await expect(pushOrFold).toContainText('mangan');
  // Opponent discards appear right beside the Fold hand, with their sideways riichi discard.
  await expect(pushOrFold.locator('.basics__discards .tile--sideways')).toHaveCount(1);

  const further = section(page, 'Going further');
  const book = further.getByRole('link', { name: 'Riichi Book 1' });
  await expect(book).toHaveAttribute('href', 'https://dainachiba.github.io/RiichiBooks/');

  // Follows #1 section 6 keyboard-only punctuation rules.
  const prose = await page.locator('main').innerText();
  expect(prose).not.toMatch(/[—–“”‘’…]/);
  expect(prose).not.toContain(' - ');

  // Nothing follows it on the road.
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
