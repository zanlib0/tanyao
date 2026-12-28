/** The Junior chapter: what changes from Baby, dora, and the yaku Junior adds. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });
const PATHS = ['/junior', '/dora', '/junior/yaku'];

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('a stop shows what changes from Baby', async ({ page }) => {
  await page.goto('/junior');
  await expect(section(page, 'Add the dragons')).toContainText('120 tiles');
  await expect(section(page, 'Add the dragons').getByRole('img')).toHaveCount(3);
  await expect(section(page, 'Longer hands')).toContainText('takes 13 tiles');
  await expect(section(page, 'Longer hands')).toContainText('four groups and a pair');
  await expect(section(page, 'Longer hands').getByRole('img')).toHaveCount(14);
  await expect(section(page, 'Seven pairs')).toContainText('Seven different pairs');
  await expect(section(page, 'Seven pairs').getByRole('img')).toHaveCount(14);
});

test('a stop on dora: the stack, the indicator, what it is worth and uradora', async ({ page }) => {
  await page.goto('/dora');
  await expect(section(page, 'Setting up')).toContainText('stack of two');
  await expect(section(page, 'Setting up').getByRole('img', { name: 'face-down tile' })).toHaveCount(1);
  const reading = section(page, 'Reading the indicator');
  await expect(reading).toContainText('After 9 comes 1');
  await expect(reading).toContainText('Green, Red, White, then Green again');
  // 3 of dots names 4, 9 of bamboo names 1, and Red names White.
  await expect(reading.getByRole('listitem').nth(1).getByRole('img', { name: /sou|pin|man/ })).toHaveCount(2);
  await expect(reading.getByRole('listitem')).toHaveCount(3);
  await expect(section(page, 'What they are worth')).toContainText('adds 1 han');
  await expect(section(page, 'What they are worth')).toContainText('not yaku');
  await expect(section(page, 'Uradora')).toContainText('after declaring Riichi');
  await expect(section(page, 'Uradora')).toContainText('under the indicator');
});

test('a yaku stop lists what Junior adds, each with an example, its han and its open value', async ({ page }) => {
  await page.goto('/junior/yaku');
  await expect(page.getByRole('main')).toContainText('A hand is open once you take');
  const expected = [
    ['Dragon Triplet 1 han', 'Same when open'],
    ['Half Outside Hand 2 han', '1 han when open'],
    ['Mixed Triple Sequence 2 han', '1 han when open'],
    ['Pure Straight 2 han', '1 han when open'],
    ['All Triplets 2 han', 'Same when open'],
    ['Seven Pairs 2 han', 'Closed only'],
    ['Half Flush 3 han', '2 han when open'],
    ['Full Flush 6 han', '5 han when open'],
  ];
  const yaku = page.getByRole('main').getByRole('listitem');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(expected.map(([name]) => name!));
  for (const [at, [, open]] of expected.entries()) {
    await expect(yaku.nth(at)).toContainText(open!);
    await expect(yaku.nth(at).getByRole('img')).toHaveCount(14);
  }
});

test('nothing in the chapter speaks of what Junior does not have', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    // Text only: a tile's name can be "chii".
    expect(await main.innerText(), path).not.toMatch(/\b(pon|chii|kan|kans|furiten|winds?|fu)\b/i);
  }
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}, each hand in one row`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next/ })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      const right = await page
        .locator('.tile')
        .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
      expect(right, path).toBeLessThanOrEqual(width);
      const rows = await page
        .locator('.hand-row')
        .evaluateAll((all) =>
          all.map((row) => new Set([...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().top)).size),
        );
      expect(rows.every((count) => count === 1), path).toBe(true);
    }
  });
}

test('by keyboard from the dragons to a first hand, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Junior').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Junior', level: 1 })).toBeFocused();
  for (const next of ['Dora', 'Junior yaku']) {
    await page.keyboard.press('Tab');
    await expect(button(page, `Next ${next}`)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: next, level: 1 })).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Play Junior')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
