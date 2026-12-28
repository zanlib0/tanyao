/** The Family chapter: furiten, the closed Kan and the yaku Family adds. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });
const PATHS = ['/family', '/family/yaku'];
const down = { name: 'face-down tile' } as const;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('furiten: a hand with its waits and discards, three cases, and never a Tsumo', async ({ page }) => {
  await page.goto('/family');
  const furiten = section(page, 'Furiten');
  await expect(furiten.locator('.hand-row').getByRole('img')).toHaveCount(13);
  const rows = furiten.locator('.basics__waits');
  await expect(rows.filter({ hasText: 'Waits' }).getByRole('img')).toHaveCount(2);
  await expect(rows.filter({ hasText: 'Your discards' }).getByRole('img')).toHaveCount(5);
  await expect(rows.filter({ hasText: 'Another player discards' }).getByRole('img')).toHaveCount(1);
  await expect(furiten.getByRole('heading', { level: 3 })).toHaveText([
    'You discarded a wait',
    'You passed one up',
    'You passed one up after Riichi',
  ]);
  await expect(furiten).toContainText('not the one discarded now');
  await expect(furiten).toContainText('no Ron until your next turn');
  await expect(furiten).toContainText('No Ron for the rest of the hand');
  await expect(furiten).toContainText('Furiten never stops a Tsumo');
});

test('closed Kan: four in hand, how it is laid down, the replacement, and a closed hand', async ({ page }) => {
  await page.goto('/family');
  const kan = section(page, 'Closed Kan');
  const hands = kan.locator('.hand-row');
  await expect(hands.first().getByRole('img', down)).toHaveCount(0);
  await expect(hands.first().getByRole('img')).toHaveCount(14);
  await expect(hands.last().locator('.group').last().getByRole('img', down)).toHaveCount(2);
  await expect(kan).toContainText('replacement tile');
  await expect(kan).toContainText('stays closed');
});

test('it says where the app differs', async ({ page }) => {
  await page.goto('/family');
  await expect(section(page, 'At a table')).toContainText('after seeing your next draw');
  await expect(section(page, 'At a table')).toContainText('before the next player draws');
});

test('a yaku stop lists what Family adds, with open values, the yakuman apart', async ({ page }) => {
  await page.goto('/family/yaku');
  const expected = {
    Yaku: [
      ['Ippatsu 1 han', 'Closed only'],
      ['Under the Sea 1 han', 'Same when open'],
      ['After a Kan 1 han', 'Same when open'],
      ['Pure Double Sequence 1 han', 'Closed only'],
      ['Double Riichi 2 han', 'Closed only'],
      ['All Terminals and Honours 2 han', 'Same when open'],
      ['Triple Triplets 2 han', 'Same when open'],
      ['Three Concealed Triplets 2 han', 'Same when open'],
      ['Little Three Dragons 2 han', 'Same when open'],
      ['Fully Outside Hand 3 han', '2 han when open'],
      ['Twice Pure Double Sequence 3 han', 'Closed only'],
    ],
    Yakuman: [
      ['Blessing of Heaven 14 han', 'Closed only'],
      ['Four Concealed Triplets 14 han', 'Closed only'],
      ['Big Three Dragons 14 han', 'Same when open'],
      ['All Terminals 14 han', 'Same when open'],
      ['All Green 14 han', 'Same when open'],
      ['Nine Gates 14 han', 'Closed only'],
    ],
  };
  for (const [part, list] of Object.entries(expected)) {
    await expect(section(page, part).getByRole('heading', { level: 3 })).toHaveText(list.map(([name]) => name!));
    for (const [at, [, open]] of list.entries()) {
      await expect(section(page, part).getByRole('listitem').nth(at)).toContainText(open!);
    }
  }
  const item = (name: string) => page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) });
  await expect(item('Ippatsu 1 han')).toContainText('Any call breaks it: Pon, Chii or Kan');
  await expect(item('Under the Sea 1 han')).toContainText('Ron on the last discard is Houtei: also 1 han');
  await expect(item('After a Kan 1 han').getByRole('img', down)).toHaveCount(2);
  await expect(section(page, 'Yakuman')).toContainText('14 han, worth 24,000 points.');
  await expect(section(page, 'Yakuman')).not.toContainText(/discarder|each player/i);
});

test('nothing in the chapter speaks of what Family does not have', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    // Text only: a tile's name can be "nan".
    expect(await main.innerText(), path).not.toMatch(/\b(winds?|fu|seat|round|added|open kan|kan dora)\b/i);
    await expect(main.getByRole('img', { name: /\b(ton|nan|shaa|pei)$/ })).toHaveCount(0);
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
          all.map((row) => new Set([...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().bottom)).size),
        );
      expect(rows.every((count) => count === 1), path).toBe(true);
    }
  });
}

test('by keyboard from the road to a first hand, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Family').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Family', level: 1 })).toBeFocused();
  for (const [next, title] of [['Family yaku', 'Family yaku'], ['Play Family', null]] as const) {
    await page.keyboard.press('Tab');
    await expect(button(page, `Next ${next}`)).toBeFocused();
    await page.keyboard.press('Enter');
    if (title) await expect(page.getByRole('heading', { name: title, level: 1 })).toBeFocused();
  }
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Family yaku').tap();
  await button(page, 'Next Play Family').tap();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
