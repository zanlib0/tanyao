/** The Riichi chapter: winds, seats, the wall and the deal, Kan, and the yaku Riichi adds. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });
const PATHS = ['/riichi', '/riichi/kan', '/riichi/yaku'];
const down = { name: 'face-down tile' } as const;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('winds: seat and round wind, what their triplets are worth, and their dora order', async ({ page }) => {
  await page.goto('/riichi');
  const winds = section(page, 'Winds');
  await expect(winds).toContainText('136 tiles');
  await expect(winds).toContainText('seat wind');
  await expect(winds).toContainText('round wind, East when a game starts');
  await expect(winds).toContainText('A wind that is both counts twice');
  await expect(winds.locator('.wind-examples li')).toHaveText([
    'You are South1 han',
    'You are South1 han',
    'You are SouthNo yaku',
    'You are East2 han',
  ]);
  await expect(winds).toContainText('the round wind is always East');
  const cycle = await winds
    .locator('.basics__cycle .tile')
    .evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')!.split(' ').pop()));
  expect(cycle).toEqual(['ton', 'nan', 'shaa', 'pei', 'ton']);
});

test('seats: dice choose East, and the others follow to the right', async ({ page }) => {
  await page.goto('/riichi');
  const seats = section(page, 'Seats');
  await expect(seats).toContainText('the first dealer');
  await expect(seats).toContainText('South sits on East’s right, West opposite, North on East’s left');
  await expect(seats).toContainText('not how a compass runs');
  const middle = async (name: string) => {
    const box = (await seats.getByRole('listitem').filter({ hasText: name }).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const [east, south, west, north] = [await middle('East'), await middle('South'), await middle('West'), await middle('North')];
  expect(south.x).toBeGreaterThan(east.x);
  expect(north.x).toBeLessThan(east.x);
  expect(west.y).toBeLessThan(south.y);
  expect(east.y).toBeGreaterThan(south.y);
});

test('the wall and the break, in words and from above', async ({ page }) => {
  await page.goto('/riichi');
  const wall = section(page, 'The wall');
  await expect(wall).toContainText('17 stacks, 2 tiles high');
  await expect(wall).toContainText('136 tiles');
  await expect(wall).toContainText('East rolls two dice');
  await expect(wall).toContainText('from the right end, as its owner sees it');
  const whole = wall.getByRole('img', { name: /a square of four sides of 17 stacks/ });
  await expect(whole).toHaveAccessibleName(/East: 5, 9\. South: 2, 6, 10\. West: 3, 7, 11\. North: 4, 8, 12\./);
  await expect(whole.locator('.wall-map__stack')).toHaveCount(68);
  const broken = wall.getByRole('img', { name: /broken on South’s side after 10 stacks/ });
  await expect(broken.locator('.wall-map__stack--live')).toHaveCount(61);
  await expect(broken.locator('.wall-map__stack--dead')).toHaveCount(6);
  await expect(broken.locator('.wall-map__stack--shown')).toHaveCount(1);
  for (const word of ['count 10', 'break', 'dead wall', 'deal']) await expect(broken).toContainText(word);

  // South's side runs down the right from its owner's right: the break under the 10th stack,
  // and the indicator third from it.
  const tops = await broken
    .locator('.wall-map__stack')
    .evaluateAll((all) => all.map((s) => [s.getAttribute('class')!.split('--')[1]!, Number(s.getAttribute('y'))] as const));
  const shown = tops.find(([kind]) => kind === 'shown')![1];
  const dead = tops.filter(([kind]) => kind !== 'live').map(([, y]) => y);
  expect(dead.filter((y) => y > shown)).toHaveLength(2);
  expect(dead.filter((y) => y < shown)).toHaveLength(4);
});

test('the dead wall: 14 tiles, the indicator face up on the third stack', async ({ page }) => {
  await page.goto('/riichi');
  const dead = section(page, 'The dead wall');
  await expect(dead).toContainText('14 tiles');
  await expect(dead).toContainText('7 stacks');
  const stacks = dead.getByRole('list', { name: 'Dead wall, from the break' }).getByRole('listitem');
  await expect(stacks).toHaveCount(7);
  await expect(stacks.getByRole('img', down)).toHaveCount(6);
  await expect(stacks.nth(2).getByRole('img', down)).toHaveCount(0);
  await expect(stacks.nth(2).getByRole('img')).toHaveCount(1);
});

test('the deal: four at a time three times, then one each, and East’s extra', async ({ page }) => {
  await page.goto('/riichi');
  const deal = section(page, 'The deal');
  await expect(deal).toContainText('East takes 4 tiles (2 stacks)');
  await expect(deal).toContainText('Go round 3 times, until everyone has 12');
  await expect(deal).toContainText('one tile each: East, South, West, North');
  await expect(deal).toContainText('East takes one more');
  await expect(deal).toContainText('East has 14 tiles');
  const stacks = deal.getByRole('list', { name: 'The last stacks of the deal' }).getByRole('listitem');
  await expect(stacks).toHaveText(['Top: EastUnder: South', 'Top: WestUnder: North', 'Top: East']);
  // As the side's owner sees them, the deal runs from right to left.
  const lefts = await stacks.evaluateAll((all) => all.map((each) => each.getBoundingClientRect().left));
  expect(lefts).toEqual([...lefts].sort((a, b) => b - a));
  await expect(deal).toContainText('right to left as that side’s owner sees them');
});

test('open and added Kan: each laid down for every player it can come from', async ({ page }) => {
  await page.goto('/riichi/kan');
  await expect(page.locator('main')).toContainText('The app has only closed Kan');
  const where = (name: string) =>
    section(page, name)
      .locator('.kan-calls li')
      .evaluateAll((all) =>
        all.map((li) => ({
          from: li.textContent,
          // Each place along the group: a sideways tile, a pair of them, or upright.
          places: [...li.querySelector('.group')!.children].map((child) =>
            child.matches('.added-kan') ? child.querySelectorAll('.tile--sideways').length : Number(child.matches('.tile--sideways')),
          ),
        })),
      );
  expect(await where('Open Kan')).toEqual([
    { from: 'From left', places: [1, 0, 0, 0] },
    { from: 'From across', places: [0, 1, 0, 0] },
    { from: 'From right', places: [0, 0, 0, 1] },
  ]);
  expect(await where('Added Kan')).toEqual([
    { from: 'From left', places: [2, 0, 0] },
    { from: 'From across', places: [0, 2, 0] },
    { from: 'From right', places: [0, 0, 2] },
  ]);
});

for (const width of [360, 1280]) {
  test(`every called group stands on one line, an added tile beyond it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/riichi/kan');
    const groups = await page.locator('main .group:has(.tile--sideways)').evaluateAll((all) =>
      all.map((group) => {
        // The added tile is the first of the two stacked; every other tile is the Pon or Kan as called.
        const added = group.querySelector('.added-kan > :first-child .tile__box');
        // The boxes are what is seen: a stretched tile reaches further than its picture.
        const bottoms = [...group.querySelectorAll('.tile__box')]
          .filter((tile) => tile !== added)
          .map((tile) => tile.getBoundingClientRect().bottom);
        const taken = group.querySelector('.added-kan > :last-child .tile__box');
        return {
          apart: Math.max(...bottoms) - Math.min(...bottoms),
          beyond: !added || added.getBoundingClientRect().bottom <= taken!.getBoundingClientRect().top + 1,
        };
      }),
    );
    // Three open, three added, two in the table and the one robbed.
    expect(groups).toHaveLength(9);
    for (const { apart, beyond } of groups) {
      expect(apart).toBeLessThanOrEqual(1);
      expect(beyond).toBe(true);
    }
    // The tile taken stays on the line that says so.
    const [words, tile] = await page.getByText('and take', { exact: true }).evaluate((span) => {
      const text = document.createRange();
      text.selectNode(span.firstChild!);
      return [text.getBoundingClientRect().toJSON(), span.querySelector('.tile')!.getBoundingClientRect().toJSON()] as DOMRect[];
    });
    expect(words!.right).toBeLessThanOrEqual(tile!.left);
    expect(words!.top).toBeGreaterThan(tile!.top);
    expect(words!.bottom).toBeLessThan(tile!.bottom);
  });
}

test('the three Kans side by side, the dead wall, robbing, Riichi and the limit', async ({ page }) => {
  await page.goto('/riichi/kan');
  await expect(section(page, 'All three').getByRole('row')).toHaveText([
    'KanYour handNew dora',
    'ClosedStays closedAt once',
    'OpenOpens itAfter your discard',
    'AddedAlready openAfter your discard',
  ]);
  await expect(section(page, 'All three')).toContainText('draw a replacement tile from the dead wall');
  await expect(section(page, 'Open Kan')).toContainText('Ron comes first, then Pon or Kan, then Chii');
  const dead = section(page, 'At the dead wall');
  await expect(dead).toContainText('from the end at the break: the top tile of stack 1');
  await expect(dead).toContainText('the top tile of stack 4, then 5, 6 and 7');
  await expect(dead).toContainText('leaves one draw fewer');
  await expect(dead).toContainText('Closed Kan: at once');
  await expect(dead).toContainText('Open or added Kan: after your discard');
  const stacks = dead.getByRole('list', { name: 'Dead wall, from the break' }).getByRole('listitem');
  await expect(stacks.getByRole('img', down)).toHaveCount(5);
  const rob = section(page, 'Robbing a Kan');
  await expect(rob).toContainText('a yaku worth 1 han');
  await expect(rob).toContainText('A closed Kan cannot be robbed');
  const after = section(page, 'After Riichi');
  await expect(after).toContainText('No open or added Kan');
  await expect(after).toContainText('only with the tile you just drew, and only if your waits stay the same');
  await expect(section(page, 'Four at most')).toContainText('Only four Kans can be made in one hand');
});

test('red fives: what they are worth, and that the app has none', async ({ page }) => {
  await page.goto('/riichi');
  const red = section(page, 'Red fives');
  await expect(red).toContainText('one five in each suit is red');
  await expect(red).toContainText('worth 1 han, like a dora. It is not a yaku');
  await expect(red).toContainText('The app does not have them');
});

test('a yaku stop lists what Riichi adds, Pinfu in full and Thirteen Orphans as a shape', async ({ page }) => {
  await page.goto('/riichi/yaku');
  const expected = {
    Yaku: [
      ['Pinfu 1 han', 'Closed only'],
      ['Seat Wind 1 han', 'Same when open'],
      ['Round Wind 1 han', 'Same when open'],
      ['Three Kans 2 han', 'Same when open'],
    ],
    Yakuman: [
      ['Blessing of Earth', 'Closed only'],
      ['Thirteen Orphans', 'Closed only'],
      ['Four Little Winds', 'Same when open'],
      ['Four Big Winds', 'Same when open'],
      ['All Honours', 'Same when open'],
      ['Four Kans', 'Same when open'],
    ],
  };
  for (const [part, list] of Object.entries(expected)) {
    await expect(section(page, part).getByRole('heading', { level: 3 })).toHaveText(list.map(([name]) => name!));
    for (const [at, [, open]] of list.entries()) {
      await expect(section(page, part).getByRole('listitem').nth(at)).toContainText(open!);
    }
  }
  const yakuman = section(page, 'Yakuman');
  await expect(yakuman).not.toContainText('14 han');
  await expect(yakuman).toContainText('32,000 points, or 48,000 to East. By Ron the discarder pays it all');
  await expect(yakuman).toContainText('East pays 16,000 and the others 8,000, or each pays 16,000 when you are East');
  await expect(yakuman).toContainText('Two yakuman in one hand pay double');
  const pinfu = section(page, 'Pinfu in full');
  for (const text of ['A closed hand', 'Four sequences', 'not a dragon, your seat wind or the round wind', 'two-sided', 'gap, an edge or the pair']) {
    await expect(pinfu).toContainText(text);
  }
  await expect(pinfu.locator('.hand-row').getByRole('img')).toHaveCount(13);
  const shape = section(page, 'A third winning shape');
  await expect(shape).toContainText('Thirteen Orphans');
  await expect(shape.locator('.hand-row').getByRole('img')).toHaveCount(14);
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}, each hand in one row, the pictures readable`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next/ })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      // Nothing runs past the column of text.
      const past = await page.locator('main.basics').evaluate((main) => {
        const column = main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight);
        return [...main.querySelectorAll('*')]
          .filter((each) => each.getBoundingClientRect().right > column + 0.5)
          .map((each) => `${each.tagName} ${each.textContent}`);
      });
      expect(past, path).toEqual([]);
      const rows = await page
        .locator('.hand-row')
        .evaluateAll((all) =>
          all.map((row) => new Set([...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().bottom)).size),
        );
      expect(rows.every((count) => count === 1), path).toBe(true);
    }
    await page.goto('/riichi');
    // The words in the pictures are no smaller than the small labels elsewhere.
    const words = await page
      .locator('.wall-map text')
      .evaluateAll((all) => Math.min(...all.map((text) => text.getBoundingClientRect().height)));
    expect(words).toBeGreaterThanOrEqual(13);
  });
}

test('by keyboard from the road to a first hand, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Riichi').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Riichi', level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Kan')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Kan', level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Riichi yaku')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Riichi yaku', level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Fu')).toBeFocused();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Playing Riichi').tap();
  await button(page, 'Next Kan').tap();
  await expect(page.getByRole('heading', { name: 'Kan', level: 1 })).toBeVisible();
  // A second tap in the same place at once would count as a double press.
  await button(page, 'Levels').tap();
  await button(page, 'Kan').tap();
  await button(page, 'Next Riichi yaku').tap();
  await expect(page.getByRole('heading', { name: 'Riichi yaku', level: 1 })).toBeVisible();
});
