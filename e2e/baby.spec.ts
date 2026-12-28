/** The Baby chapter: the pages that are enough to play Baby with a real set. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });

/** The han table: each range of han and what the hand is worth. */
const HAN_ROWS = [
  'HanWorth',
  '1900',
  '21,500',
  '33,000',
  '4–56,000',
  '6–79,000',
  '8–1012,000',
  '11–1318,000',
  '14+24,000',
];

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('Basics says a hand needs a yaku, and shows the three of Baby', async ({ page }) => {
  await page.goto('/basics');
  const yaku = section(page, 'Yaku and han');
  await expect(yaku).toContainText('A winning hand needs a yaku as well as its groups and pair.');
  await expect(yaku.getByRole('heading', { level: 3 })).toHaveText([
    'Fully Concealed Hand 1 han',
    'Riichi 1 han',
    'All Simples 1 han',
  ]);
  for (const example of await yaku.getByRole('listitem').all()) {
    await expect(example.getByRole('img')).toHaveCount(11);
  }
});

test('the page on playing Baby has the whole game', async ({ page }) => {
  await page.goto('/baby');
  const main = page.getByRole('main');
  await expect(main).toContainText('In the app you play Baby alone, so there is no Ron.');
  for (const [title, ...says] of [
    ['Setting up', 'only the three suits', 'face down', 'takes 10 tiles', 'no wall', 'dealer draws first', 'to the right'],
    ['Discards', 'face up in front of you, in rows of six'],
    ['Winning', 'Say “Tsumo”', 'Say “Ron”', 'anyone’s discard'],
    ['Riichi', 'one tile from winning', 'Say “Riichi”', '1000-point stick', 'sideways', 'locked'],
    [
      'Points',
      '25,000',
      'Ron: the discarder pays it all',
      'Tsumo: the other three split it equally',
      'all Riichi sticks',
      'stay there',
      'players Ron the same discard, the discarder pays each in full',
      'first winner to the discarder’s right',
    ],
    ['The next hand', 'wins deals again', 'to the right deals', 'been dealer and lost it', 'Most points wins'],
  ]) {
    for (const text of says) await expect(section(page, title!)).toContainText(text, { ignoreCase: true });
  }
  const points = section(page, 'Points');
  await expect(points.getByRole('list').getByRole('listitem')).toHaveText(['100', '1000', '5000', '10000']);
  await expect(points.getByRole('row')).toHaveText(HAN_ROWS);
  await expect(section(page, 'Discards').getByRole('img', { name: /sideways/ })).toHaveCount(1);
});

for (const level of ['Baby', 'Junior', 'Family']) {
  test(`the ${level} in-game guide has the same table and rules`, async ({ page }) => {
    await page.goto(`/?level=${level.toLowerCase()}&seed=1`);
    await button(page, 'Guide').click();
    const guide = page.getByRole('dialog', { name: `${level} guide` });
    const points = guide.locator('section').filter({ has: page.getByRole('heading', { name: 'Points', exact: true }) });
    await expect(points.getByRole('row')).toHaveText(HAN_ROWS);
    await expect(points).toContainText('Ron: the discarder pays it all.');
    await expect(points).toContainText('Tsumo: the other three split it equally.');
    await expect(guide).not.toContainText(/each pays|three shares/i);
  });
}

test('the page on tile efficiency has the shapes, ready and useful tiles', async ({ page }) => {
  await page.goto('/efficiency');
  const main = page.getByRole('main');
  for (const text of ['Two-sided shape', 'Gap shape', 'Edge shape', 'up to 8 tiles', 'Ready (tenpai)', 'Useful (ukeire)']) {
    await expect(main).toContainText(text);
  }
});

test('nothing in the chapter speaks of what Baby does not have', async ({ page }) => {
  for (const path of ['/basics', '/efficiency', '/baby']) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    // Text only: a tile's name can be "chii".
    expect(await main.innerText(), path).not.toMatch(/\b(pon|chii|kan|kans|dora|uradora|furiten|dragons?|winds?|fu)\b/i);
  }
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ['/basics', '/efficiency', '/baby']) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next/ })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      const right = await page
        .locator('.tile')
        .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
      expect(right, path).toBeLessThanOrEqual(width);
    }
  });
}

test('by keyboard from the road to a first hand', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Tile efficiency').press('Enter');
  await button(page, 'Next Playing Baby').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Baby', level: 1 })).toBeFocused();
  await button(page, 'Next Play Baby').press('Enter');
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Playing Baby').tap();
  await button(page, 'Next Play Baby').tap();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
