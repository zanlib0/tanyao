import { expect, test, type Page } from '@playwright/test';

const basics = (page: Page) => page.getByRole('heading', { name: 'Basics', level: 1 });
const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
const levels = (page: Page) => page.getByRole('list', { name: 'Levels' });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('a new player sees the basics once, on the way to the level they chose', async ({ page }) => {
  await page.goto('./');
  await press(page, '2. Junior');
  await expect(basics(page)).toBeFocused();
  await press(page, 'Play Junior');
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  expect(page.url()).toMatch(/level=junior&seed=\d+/);

  // Back from the hand is the picker, not the page again.
  await page.goBack();
  await expect(levels(page)).toBeVisible();
  await press(page, '1. Baby');
  await expect(hand(page).getByRole('button')).toHaveCount(11);
});

test('Back, Forward and reload keep to the basics page', async ({ page }) => {
  await page.goto('./');
  await press(page, '3. Family');
  await page.reload();
  await expect(basics(page)).toBeVisible();
  await page.goBack();
  await expect(levels(page)).toBeVisible();
  await page.goForward();
  await expect(basics(page)).toBeVisible();
  await page.goBack();

  // Seen, if not to the end.
  await page.reload();
  await press(page, '3. Family');
  await expect(hand(page)).toBeVisible();
});

test('the basics open again from the picker, and lead back to it', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('tanyao.level', 'baby'));
  await page.reload();
  const open = page.getByRole('button', { name: 'Basics' });
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(basics(page)).toBeFocused();
  // The arrow comes before the title.
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Levels' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(open).toBeFocused();

  // Pressed twice at once, it still stops at the picker.
  await open.click();
  await page.getByRole('button', { name: 'Levels' }).evaluate((button) => {
    (button as HTMLElement).click();
    (button as HTMLElement).click();
  });
  await expect(levels(page)).toBeVisible();
});

test('someone who has played is not shown the basics unasked', async ({ page }) => {
  // An address goes straight to its hand, and counts as having played.
  await page.goto('./?level=baby&seed=42');
  await expect(hand(page)).toBeVisible();
  await page.goto('./');
  await press(page, '4. Riichi');
  await expect(hand(page)).toBeVisible();
});

test('with storage refused, the basics still come only once', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Refused', 'SecurityError');
      },
    });
  });
  await page.goto('./');
  await press(page, '1. Baby');
  await press(page, 'Play Baby');
  await expect(hand(page)).toBeVisible();
  await press(page, 'Levels');
  await press(page, '1. Baby');
  await expect(hand(page)).toBeVisible();
});

test('the page and the level guide call a meld a group', async ({ page }) => {
  await page.goto('./');
  await press(page, '3. Family');
  await expect(page.getByRole('heading', { name: 'Groups and pairs' })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText('Sequences and triplets are both groups.');
  await expect(main).toContainText('three groups and a pair');
  await expect(main).toContainText('four groups and a pair');
  await expect(main).not.toContainText(/meld/i);

  await press(page, 'Play Family');
  await press(page, 'Guide');
  const guide = page.getByRole('dialog', { name: 'Family guide' });
  await expect(guide).toContainText('Four groups and a pair');
  await expect(guide).toContainText('A 1, 9 or honour in every group and the pair, with a sequence.');
  await expect(guide).toContainText('A 1 or 9 in every group and the pair, with a sequence.');
  await expect(guide).not.toContainText(/meld/i);
});

test('the page is pictures with names, and its way out never scrolls away', async ({ page }) => {
  await page.goto('./');
  await press(page, '1. Baby');
  const suits = page.getByRole('listitem').filter({ hasText: /Characters|Dots|Bamboo/ });
  await expect(suits).toHaveCount(3);
  for (const suit of await suits.all()) await expect(suit.getByRole('img')).toHaveCount(9);
  await expect(page.getByRole('img', { name: '(9) kyuu-sou, just drawn' })).toBeVisible();

  for (const [width, height] of [[360, 740], [740, 360], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('button', { name: 'Play Baby' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // No row of tiles breaks or runs off the side.
    const right = await page
      .locator('.tile')
      .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
    expect(right).toBeLessThanOrEqual(width);
  }

  await press(page, 'Play Baby');
  await expect(hand(page)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
