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
  await expect(furiten).toContainText('you cannot Ron on any of them, only Tsumo');
  await expect(furiten.getByRole('heading', { level: 3 })).toHaveText([
    'You discarded a wait',
    'You passed one up',
    'You passed one up after Riichi',
  ]);
  await expect(furiten).toContainText('until you change to waits you have not discarded');
  await expect(furiten).toContainText('Discards others took still count');
  await expect(furiten).toContainText('no Ron until your next turn');
  await expect(furiten).toContainText('even with no yaku for it');
  await expect(furiten).toContainText('No Ron for the rest of the hand');
});

const diagram = (page: Page) => page.locator('.furiten-diagram');
const row = (page: Page, name: string) => diagram(page).getByRole('group', { name, exact: true });
const tile = (page: Page, name: string) => diagram(page).getByRole('button', { name, exact: true });
const [FIVE, EIGHT] = ['(5) uu-sou', '(8) paa-sou'];

/** What is said of each wait: by Ron, the tile shown as the reason, and by Tsumo. */
const wins = (page: Page) =>
  diagram(page)
    .locator('tbody tr')
    .evaluateAll((rows) =>
      rows.map((one) => {
        const [wait, why] = [...one.querySelectorAll('[role=img]')].map((img) => img.getAttribute('aria-label'));
        const [ron, tsumo] = [...one.querySelectorAll('td')].map((cell) => cell.textContent.trim());
        return [wait, why ? `${ron} ${why}` : ron, tsumo];
      }),
    );
const IN_FURITEN = [
  [FIVE, 'No: you discarded it', 'Yes'],
  [EIGHT, `No: you discarded ${FIVE}`, 'Yes'],
];

test('the diagram opens on a hand in furiten, with both waits and why neither can Ron', async ({ page }) => {
  await page.goto('/family');
  await expect(diagram(page).locator('.hand-row').getByRole('img')).toHaveCount(13);
  await expect(row(page, 'Your discards').getByRole('button')).toHaveCount(5);
  await expect(row(page, 'Your discards').getByRole('button', { name: FIVE })).toBeVisible();
  await expect(row(page, 'Not discarded').getByRole('button')).toHaveCount(1);
  expect(await wins(page)).toEqual(IN_FURITEN);
});

test('discards put in and taken out change which waits can Ron, never Tsumo', async ({ page, hasTouch }) => {
  const press = (name: string) => (hasTouch ? tile(page, name).tap() : tile(page, name).click());
  await page.goto('/family');
  const height = (await diagram(page).boundingBox())!.height;

  // A tile that is no wait makes no difference.
  await press('(1) ii-pin');
  await expect(row(page, 'Not discarded').getByRole('button', { name: '(1) ii-pin' })).toBeVisible();
  expect(await wins(page)).toEqual(IN_FURITEN);

  await press(FIVE);
  await expect(row(page, 'Your discards').getByRole('button')).toHaveCount(3);
  expect(await wins(page)).toEqual([
    [FIVE, 'Yes', 'Yes'],
    [EIGHT, 'Yes', 'Yes'],
  ]);

  await press(EIGHT);
  await expect(row(page, 'Your discards').getByRole('button').last()).toHaveAccessibleName(EIGHT);
  expect(await wins(page)).toEqual([
    [FIVE, `No: you discarded ${EIGHT}`, 'Yes'],
    [EIGHT, 'No: you discarded it', 'Yes'],
  ]);

  await press(FIVE);
  expect(await wins(page)).toEqual([
    [FIVE, 'No: you discarded it', 'Yes'],
    [EIGHT, 'No: you discarded it', 'Yes'],
  ]);

  // Every tile in one row, then in the other: nothing around them moves.
  await press('(1) ii-pin');
  await expect(row(page, 'Your discards').getByRole('button')).toHaveCount(6);
  const fits = async () => {
    expect((await diagram(page).boundingBox())!.height).toBe(height);
    const edges = await diagram(page)
      .locator('.furiten-diagram__tiles .tile')
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect()).map(({ top, right }) => ({ top, right })));
    expect(new Set(edges.map(({ top }) => top)).size).toBe(1);
    expect(Math.max(...edges.map(({ right }) => right))).toBeLessThanOrEqual(page.viewportSize()!.width);
  };
  await fits();
  for (let left = 5; left >= 0; left--) {
    const first = row(page, 'Your discards').getByRole('button').first();
    await (hasTouch ? first.tap() : first.click());
    await expect(row(page, 'Your discards').getByRole('button')).toHaveCount(left);
  }
  await fits();
});

test('by keyboard: a tile keeps the focus as it changes rows', async ({ page }) => {
  await page.goto('/family');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(tile(page, FIVE)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(row(page, 'Not discarded').getByRole('button', { name: FIVE })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(tile(page, EIGHT)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(row(page, 'Your discards').getByRole('button', { name: EIGHT })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(tile(page, FIVE)).toBeFocused();
});

test('a tile travels from one row to the other', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/family');
  const before = (await tile(page, FIVE).locator('.tile__box').boundingBox())!;
  // Held as they set out.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      animation.pause();
      return animation;
    };
  });
  await tile(page, FIVE).click();
  await expect(row(page, 'Not discarded').getByRole('button')).toHaveCount(2);
  const start = (await tile(page, FIVE).locator('.tile__box').boundingBox())!;
  expect(start.x).toBeCloseTo(before.x, 0);
  expect(start.y).toBeCloseTo(before.y, 0);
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
  await expect(section(page, 'Yakuman')).toContainText('14 han, worth 24,000 points.');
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
  // The rows of tiles in the furiten diagram are one stop each.
  for (const name of ['Your discards', 'Not discarded']) {
    await page.keyboard.press('Tab');
    await expect(row(page, name).getByRole('button').first()).toBeFocused();
  }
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
