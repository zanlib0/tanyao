import { expect, test, type Page } from '@playwright/test';

const basics = (page: Page) => page.getByRole('heading', { name: 'Basics', level: 1 });
const levels = (page: Page) => page.getByRole('list', { name: 'Levels' });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('Back, Forward and reload keep to the basics page', async ({ page }) => {
  await page.goto('./');
  await press(page, 'Basics');
  await page.reload();
  await expect(basics(page)).toBeVisible();
  await page.goBack();
  await expect(levels(page)).toBeVisible();
  await page.goForward();
  await expect(basics(page)).toBeVisible();
});

test('the basics open again from the road, and lead back to it', async ({ page }) => {
  await page.goto('./');
  const open = page.getByRole('button', { name: 'Basics' });
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(basics(page)).toBeFocused();
  // The arrow comes before the title.
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Levels' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(open).toBeFocused();

  // Pressed twice at once, it still stops at the road.
  await open.click();
  await page.getByRole('button', { name: 'Levels' }).evaluate((button) => {
    (button as HTMLElement).click();
    (button as HTMLElement).click();
  });
  await expect(levels(page)).toBeVisible();
});

test('the page is pictures with names, and its way back never scrolls away', async ({ page }) => {
  await page.goto('./');
  await press(page, 'Basics');
  const suits = page.getByRole('listitem').filter({ hasText: /Characters|Dots|Bamboo/ });
  await expect(suits).toHaveCount(3);
  for (const suit of await suits.all()) await expect(suit.getByRole('img')).toHaveCount(9);
  await expect(page.getByRole('img', { name: '(9) kyuu-sou, just drawn' })).toBeVisible();

  for (const [width, height] of [[360, 740], [740, 360], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('button', { name: 'Levels' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // No row of tiles breaks or runs off the side.
    const right = await page
      .locator('.tile')
      .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
    expect(right).toBeLessThanOrEqual(width);
  }
});

test('the yaku headings stand clear of the tiles below them', async ({ page }) => {
  await page.goto('./basics');
  const yaku = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3 }) });
  await expect(yaku).toHaveCount(3);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    const gaps = await yaku.evaluateAll((all) =>
      all.map((item) => {
        const tops = [...item.querySelectorAll('.tile')].map((tile) => tile.getBoundingClientRect().top);
        return Math.min(...tops) - item.querySelector('h3')!.getBoundingClientRect().bottom;
      }),
    );
    for (const gap of gaps) expect(gap).toBeGreaterThan(0);
  }
});
