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

test('furiten: three cases, how long each lasts, and never a Tsumo', async ({ page }) => {
  await page.goto('/family');
  const furiten = section(page, 'Furiten');
  for (const said of [
    'you can still call tsumo',
    'You cannot call ron on a tile that you have previously discarded',
    'until you change to waits you have not discarded',
    'discards of yours that were taken by opponents',
    'you are in furiten until your next draw',
    'also applies to a wait that would not give you a yaku',
    'you are in furiten until the end of the hand',
  ]) {
    await expect(furiten).toContainText(said);
  }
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
      ['Four Concealed Triplets 14 han', 'Closed only'],
      ['Big Three Dragons 14 han', 'Same when open'],
      ['All Terminals 14 han', 'Same when open'],
      ['All Green 14 han', 'Same when open'],
      ['Nine Gates 14 han', 'Closed only'],
    ],
    'Luck yaku': [
      ['Under the Sea 1 han', 'Same when open'],
      ['Under the River 1 han', 'Same when open'],
      ['Blessing of Heaven 14 han', 'Closed only'],
      ['Blessing of Earth 14 han', 'Closed only'],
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
  await expect(item('Under the River 1 han')).toContainText('Ron on the last discard. The app does not score it.');
  await expect(item('Blessing of Earth 14 han')).toContainText('not as dealer');
  await expect(item('Blessing of Earth 14 han')).toContainText('you are always the dealer');
  const luck = section(page, 'Luck yaku');
  await expect(luck).toContainText('any winning hand will do');
  await expect(luck.locator('.tile')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Yaku', 'Yakuman', 'Luck yaku']);
  await expect(page.getByRole('main')).toContainText('Family adds 10 more, 5 yakuman and the luck yaku.');
  await expect(page.getByRole('main')).not.toContainText(/houtei/i);
  await expect(item('After a Kan 1 han').getByRole('img', down)).toHaveCount(2);
  await expect(section(page, 'Yakuman')).toContainText('14 han: a share of 8,000.');
  await expect(section(page, 'Yakuman')).not.toContainText(/discarder|each player/i);
});

const GUIDES = [
  ['family', 'Family', ['Under the Sea 1 han', 'Blessing of Heaven Yakuman, 14 han', 'Blessing of Earth Yakuman, 14 han']],
  ['riichi', 'Riichi', ['Under the Sea 1 han', 'Blessing of Heaven Yakuman', 'Blessing of Earth Yakuman']],
] as const;

for (const [level, name, luck] of GUIDES) {
  test(`the ${name} in-game guide groups the luck yaku last, under no han heading`, async ({ page, hasTouch }) => {
    await page.goto(`/?level=${level}&seed=1`);
    const open = button(page, 'Guide');
    await (hasTouch ? open.tap() : open.click());
    const guide = page.getByRole('dialog', { name: `${name} guide` });
    const groups = guide.locator('.yaku-guide');
    await expect(groups.locator('h4').last()).toHaveText('Luck yaku');
    const group = groups.last();
    await expect(group.getByRole('heading', { level: 5 })).toHaveText([...luck]);
    await expect(group).toContainText('Any winning hand will do.');
    await expect(group.locator('.tile')).toHaveCount(0);
    await expect(guide).not.toContainText(/under the river|houtei/i);
    for (const title of ['Under the Sea', 'Blessing of Heaven', 'Blessing of Earth']) {
      await expect(guide.getByRole('heading', { name: title })).toHaveCount(1);
    }
    await group.scrollIntoViewIfNeeded();
    const width = page.viewportSize()!.width;
    expect(await guide.evaluate((one) => one.scrollWidth - one.clientWidth), `at ${width}`).toBeLessThanOrEqual(0);
  });
}

test('nothing in the chapter speaks of what Family does not have', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    // Text only: a tile's name can be "nan".
    // Under furiten, a real table's open Kan is named among the calls that take a discard.
    const text = (await main.innerText()).replace('chii, pon, or open kan calls', '');
    expect(text, path).not.toMatch(/\b(winds?|fu|seat|round|added|open kan|kan dora)\b/i);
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
  for (const [next, title] of [['Family yaku', 'Family yaku'], ['Hand builder: Family', null]] as const) {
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
  await button(page, 'Next Hand builder: Family').tap();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
