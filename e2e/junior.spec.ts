/** The Junior chapter: what changes from Baby, calls and draws, dora, and the yaku Junior adds. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectDoraUnder, expectNoIndicator } from './dora';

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
  await expect(section(page, 'Longer hands')).toContainText('draws 13 tiles');
  await expect(section(page, 'Longer hands')).toContainText('four groups and a pair');
  await expect(section(page, 'Longer hands').getByRole('img')).toHaveCount(14);
  await expect(section(page, 'Seven pairs')).toContainText('can consist of seven pairs instead');
  await expect(section(page, 'Seven pairs').getByRole('img')).toHaveCount(14);
});

test('calls: who can be taken from, and what follows', async ({ page }) => {
  await page.goto('/junior');
  await expect(page.getByRole('main')).toContainText('The app has no calls and no draw payments');
  const calling = section(page, 'Calling a discard');
  await expect(calling).toContainText('any other player discards a tile that can complete a triplet in your hand, you may call pon');
  await expect(calling).toContainText('the player to your left discards a tile that can complete a sequence in your hand, you may call chii');
  await expect(calling).toContainText('ron comes first, then pon, then chii');
  const making = section(page, 'Making the call');
  await expect(making).toContainText('face up to the right of your hand');
  await expect(making).toContainText('first for left, middle for across, last for right');
  await expect(making).toContainText('you cannot discard a 2 or a 5');
  await expect(making).toContainText('turns their next discard sideways instead');
});

const diagram = (page: Page) => page.locator('.call-diagram');
const choice = (page: Page, name: string) => diagram(page).getByRole('button', { name, exact: true });
const seat = (page: Page, name: string) => diagram(page).getByRole('group', { name, exact: true });
/** What a reader can see of the steps. */
const steps = (page: Page) =>
  diagram(page)
    .getByRole('listitem')
    .evaluateAll((all) =>
      all.filter((step) => getComputedStyle(step).visibility === 'visible').map((step) => step.textContent),
    );
/** Which tiles of the called group lie sideways. */
const sideways = (page: Page) =>
  diagram(page)
    .locator('.called-group')
    .getByRole('img')
    .evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')!.endsWith('sideways')));

test('it opens on the discard, before the call, and does so again', async ({ page }) => {
  const atStart = async () => {
    await expect(choice(page, 'Pon')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice(page, 'Across')).toHaveAttribute('aria-pressed', 'true');
    await expect(seat(page, 'Across').getByRole('img', { name: '(5) uu-pin, newest' })).toBeVisible();
    await expect(diagram(page).locator('.called-group')).toHaveCount(0);
    expect(await steps(page)).toEqual(['Across discards.']);
    await expect(choice(page, 'Replay')).toHaveCount(0);
  };
  await page.goto('/junior');
  await atStart();
  await choice(page, 'Next').click();
  await expect(diagram(page).locator('.called-group')).toHaveCount(1);
  await button(page, 'Levels').click();
  await button(page, 'Playing Junior').click();
  await atStart();
});

for (const { call, from, tile, at, misses } of [
  { call: 'Pon', from: 'Left', tile: '(5) uu-pin', at: 0, misses: [] },
  { call: 'Pon', from: 'Across', tile: '(5) uu-pin', at: 1, misses: ['Left'] },
  { call: 'Pon', from: 'Right', tile: '(5) uu-pin', at: 2, misses: ['Across', 'Left'] },
  { call: 'Chii', from: 'Left', tile: '(4) suu-sou', at: 0, misses: [] },
]) {
  test(`${call} from ${from}, step by step`, async ({ page, hasTouch }) => {
    const press = (name: string) => (hasTouch ? choice(page, name).tap() : choice(page, name).click());
    await page.goto('/junior');
    await press(call);
    await press(from);
    const taken = seat(page, from).getByRole('img', { name: `${tile}, newest` });
    const hand = seat(page, 'Your hand').getByRole('img');
    const height = (await diagram(page).boundingBox())!.height;
    await expect(taken).toBeVisible();
    await expect(hand).toHaveCount(13);
    await expect(diagram(page).locator('.called-group')).toHaveCount(0);
    expect(await steps(page)).toEqual([`${from} discards.`]);

    await press('Next');
    await expect(taken).toHaveCount(0);
    await expect(diagram(page).locator('.called-group').getByRole('img').nth(at)).toHaveAccessibleName(
      `${tile}, sideways`,
    );
    expect(await sideways(page)).toEqual([0, 1, 2].map((index) => index === at));
    await expect(hand).toHaveCount(14);
    await expect(seat(page, 'You').getByRole('img')).toHaveCount(2);

    // A tile leaves the hand, and none has come to it.
    await press('Next');
    await expect(hand).toHaveCount(13);
    await expect(seat(page, 'You').getByRole('img').last()).toHaveAccessibleName('(Green) hatsu, newest');
    await expect(diagram(page)).not.toContainText('Plays next');

    await press('Next');
    await expect(seat(page, 'Right')).toContainText('Plays next');
    for (const name of ['Left', 'Across', 'Right']) {
      const note = seat(page, name).getByText('Misses a turn');
      await expect(note).toHaveCount(misses.includes(name as never) ? 1 : 0);
    }
    expect(await steps(page)).toHaveLength(4);
    expect((await diagram(page).boundingBox())!.height).toBe(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );

    await press('Replay');
    await expect(taken).toBeVisible();
  });
}

test('Chii is offered only from the left', async ({ page }) => {
  await page.goto('/junior');
  const from = diagram(page).getByRole('group', { name: 'From', exact: true }).getByRole('button');
  await expect(from).toHaveText(['Left', 'Across', 'Right']);
  await choice(page, 'Chii').click();
  await expect(from).toHaveText(['Left']);
  await expect(from).toHaveAttribute('aria-pressed', 'true');
});

test('the tile taken travels from the discards to the group, turning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/junior');
  await choice(page, 'Right').click();
  const before = (await seat(page, 'Right').locator('.tile--newest .tile__box').boundingBox())!;
  // Held as they set out.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      animation.pause();
      return animation;
    };
  });
  await choice(page, 'Next').click();
  const box = diagram(page).locator('.called-group .tile--sideways .tile__box');
  const start = (await box.boundingBox())!;
  expect(start.x + start.width / 2).toBeCloseTo(before.x + before.width / 2, 0);
  expect(start.y + start.height / 2).toBeCloseTo(before.y + before.height / 2, 0);
  const first = await box.evaluate(
    (element) => (element.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()[0]!.transform,
  );
  expect(first).toContain('rotate(-90deg)');
});

test('open hands: what they give up, and a hand that cannot win beside one that can', async ({ page }) => {
  await page.goto('/junior');
  const open = section(page, 'Open hands');
  await expect(open.getByRole('listitem')).toHaveText([
    'Cannot call riichi.',
    'Cannot get the Seven Pairs yaku.',
    'Cannot get the Fully Concealed Hand yaku.',
    'Some of the Junior new yaku are worth 1 han less.',
  ]);
  await expect(open.getByRole('heading', { level: 3 })).toHaveText(['No yaku', 'All Simples']);
  await expect(open).toContainText('cannot win, by tsumo or ron');
  await expect(open.locator('.hand-row').first().getByRole('img')).toHaveCount(14);
  await expect(open.locator('.hand-row').last().getByRole('img')).toHaveCount(14);
});

test('draws: what one, two and three ready players get', async ({ page }) => {
  await page.goto('/junior');
  const draws = section(page, 'Exhaustive draw');
  await expect(draws.locator('tbody tr')).toHaveText(['13,0001,000', '21,5001,500', '31,0003,000']);
  await expect(draws).toContainText('nobody or everybody is ready, nothing is paid');
});

test('a stop on dora: the stack, the indicator, what it is worth and uradora', async ({ page }) => {
  await page.goto('/dora');
  await expect(section(page, 'Setting up')).toContainText('stack of two');
  await expect(section(page, 'Setting up').getByRole('img', { name: 'face-down tile' })).toHaveCount(1);
  const reading = section(page, 'Reading the indicator');
  await expect(reading).toContainText('If the indicator is a 9, 1 is the dora');
  await expect(reading).toContainText('the order is Green, Red, White, and back to Green');
  await expect(section(page, 'Dora value')).toContainText('adds 1 han');
  await expect(section(page, 'Dora value')).toContainText('having two dora tiles in your hand adds 2 han, three dora is 3 han');
  await expect(section(page, 'Dora value')).toContainText('not yaku');
  await expect(section(page, 'Uradora')).toContainText('after declaring riichi');
  await expect(section(page, 'Uradora')).toContainText('under the main dora indicator');
});

for (const { choice: name, tiles } of [
  { choice: 'Characters', tiles: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
  { choice: 'Dots', tiles: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
  { choice: 'Bamboo', tiles: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
  { choice: 'Dragons', tiles: ['Green', 'Red', 'White'] },
]) {
  test(`dora: any of the ${name} as the indicator`, async ({ page, hasTouch }) => {
    const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
    await page.goto('/dora');
    const reading = section(page, 'Reading the indicator');
    const height = (await reading.boundingBox())!.height;
    await press(button(page, name));
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
    const order = reading.getByRole('group', { name, exact: true }).getByRole('button');
    await expect(order).toHaveCount(tiles.length);
    await expectNoIndicator(reading);
    for (const [at, tile] of tiles.entries()) {
      const next = (at + 1) % tiles.length;
      await press(order.nth(at));
      await expect(reading.locator('.tile[aria-pressed]')).toHaveCount(1);
      await expect(order.nth(at)).toHaveAttribute('aria-pressed', 'true');
      await expect(reading.locator('[aria-live]')).toHaveText(
        new RegExp(`^Indicator \\(${tile}\\) \\S+, dora \\(${tiles[next]}\\) \\S+$`),
      );
      await expectDoraUnder(reading, next);
    }
    expect((await reading.boundingBox())!.height).toBe(height);
  });
}

test('dora: none is chosen on opening, after changing suit, or on coming back', async ({ page }) => {
  await page.goto('/dora');
  const reading = section(page, 'Reading the indicator');
  const first = reading.getByRole('group', { name: 'Characters', exact: true }).getByRole('button').first();
  await expectNoIndicator(reading);
  await first.click();
  await expectDoraUnder(reading, 1);
  await button(page, 'Dots').click();
  await expectNoIndicator(reading);
  await button(page, 'Characters').click();
  await expectNoIndicator(reading);
  await first.click();
  await button(page, 'Levels').click();
  await button(page, 'Dora').click();
  await expectNoIndicator(reading);
});

test('the choices of dora stand on one line inside the page', async ({ page }) => {
  await page.goto('/dora');
  const boxes = await page
    .locator('.dora-diagram__choices .button')
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
  expect(new Set(boxes.map(({ top }) => top)).size).toBe(1);
  // Against the page's own margins: a diagram too wide would widen its section with it.
  expect(boxes.at(-1)!.right).toBeLessThanOrEqual(page.viewportSize()!.width - boxes[0]!.left);
});

test('a yaku stop lists what Junior adds, each with an example, its han and its open value', async ({ page }) => {
  await page.goto('/junior/yaku');
  await expect(page.getByRole('main')).toContainText('A hand is open once you call chii or pon');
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
  await expect(page.getByRole('main')).toContainText('Junior adds 8 more yaku.');
  await expect(yaku.filter({ hasText: 'Seven Pairs' })).toContainText(
    'The pairs must all be different, so four of a kind is not two pairs.',
  );
});

test('nothing in the chapter speaks of what Junior does not have', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    // Text only: a tile's name can be "chii".
    expect(await main.innerText(), path).not.toMatch(/\b(kan|kans|furiten|winds?|fu)\b/i);
  }
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}, each hand in one row`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next / })).toBeVisible();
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

test('by keyboard from the dragons to a first hand, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Junior').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Junior', level: 1 })).toBeFocused();
  // The diagram of a call can be worked on the way, and keeps the focus.
  for (const name of ['Pon', 'Chii', 'Left', 'Across', 'Right', 'Next']) {
    await page.keyboard.press('Tab');
    await expect(choice(page, name)).toBeFocused();
  }
  for (let step = 0; step < 3; step++) {
    await expect(choice(page, 'Next')).toBeFocused();
    await page.keyboard.press('Space');
  }
  await expect(choice(page, 'Replay')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Dora')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Dora', level: 1 })).toBeFocused();
  // The tiles of the dora diagram are one stop, worked with the arrows.
  for (const name of ['Characters', 'Dots', 'Bamboo', 'Dragons']) {
    await page.keyboard.press('Tab');
    await expect(button(page, name)).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(button(page, '(Green) hatsu')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(button(page, '(Red) chun')).toBeFocused();
  await expect(button(page, '(Red) chun')).toHaveAttribute('aria-pressed', 'true');
  await expectDoraUnder(page.getByRole('main'), 2);
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Junior yaku')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Junior yaku', level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Hand builder: Junior')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
