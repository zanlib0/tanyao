import { expect, test, type Page } from '@playwright/test';
import {
  ALL_KINDS,
  countFuHand,
  createRandom,
  dealFuHands,
  layFuHand,
  tileName,
  type FuCallKinds,
  type FuHandCount,
  type TileKind,
  type Wind,
} from '../src/rules';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const left = (page: Page) => page.getByRole('status');
const entry = (page: Page) => page.getByRole('textbox', { name: 'Total fu' });
const hand = (page: Page) => page.getByRole('group', { name: 'Winning hand' });
const working = (page: Page) => page.getByRole('table', { name: 'Fu' });
const continueButton = (page: Page) => button(page, 'Continue');

const kindNamed = (label: string): TileKind => ALL_KINDS.find((kind) => tileName(kind) === label)!;

const CALLS = { Chii: 'chii', Pon: 'pon', 'Open Kan': 'kan', 'Added Kan': 'added-kan' } as const;

const unmarked = (label: string) => label.replace(/, (winning tile|sideways)$/, '');

/** A called group as it lies: which tile is sideways tells who it was taken from. */
function callOf(name: string, labels: readonly string[]): FuCallKinds {
  const type = CALLS[name as keyof typeof CALLS];
  const kinds = labels.map((label) => kindNamed(unmarked(label)));
  // The first of two sideways tiles is the one added.
  const at = labels.findIndex((label) => label.endsWith(', sideways'));
  const lowest = [...kinds].sort((a, b) => ALL_KINDS.indexOf(a) - ALL_KINDS.indexOf(b))[0]!;
  const from = at === 0 ? 'left' : at === 1 ? 'across' : 'right';
  return { type, tile: lowest, from, taken: kinds[at]! };
}

/** The hand on the screen, counted from what a player can see. */
async function count(page: Page): Promise<FuHandCount & { kans: number; calls: number }> {
  const [said, tiles, kans, groups] = await page.locator('.fu-hand').evaluate((element) => {
    const names = (selector: string, from: Element = element) =>
      [...from.querySelectorAll(selector)].map((tile) => tile.getAttribute('aria-label')!);
    return [
      element.querySelector('p')!.textContent!,
      names('.tile:not(.kan .tile, .called-group .tile)'),
      names('.kan .piece:first-child .tile'),
      [...element.querySelectorAll('.called-group')].map(
        (group) => [group.parentElement!.getAttribute('aria-label')!, names('.tile', group)] as const,
      ),
    ] as const;
  });
  const calls = groups.map(([name, labels]) => callOf(name, labels));
  const [, won, seat] = /^(Tsumo|Ron) Seat (\w+), prevalent East$/.exec(said)!;
  const winning = tiles.at(-1)!;
  expect(winning).toContain(', winning tile');
  const counted = countFuHand(
    layFuHand(
      tiles.slice(0, -1).map(kindNamed),
      kindNamed(winning.replace(', winning tile', '')),
      kans.map(kindNamed),
      won === 'Ron' ? 'ron' : 'self-draw',
      seat!.toLowerCase() as Wind,
      calls,
    ),
  )!;
  return { ...counted, kans: kans.length, calls: calls.length };
}

async function openHands(page: Page) {
  await page.goto('./');
  await button(page, 'Fu drill: hands').click();
}

async function press(page: Page, total: number) {
  for (const digit of String(total)) await button(page, digit).click();
  await button(page, 'OK').click();
}

/** A total that no hand has, and that is wrong for every one. */
const WRONG = 35;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the drill opens on its first hand, from the road', async ({ page }) => {
  await openHands(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Fu drill: hands' })).toBeVisible();
  await expect(left(page)).toHaveText('10 left');
  await expect(hand(page)).toBeVisible();
  await expect(page.locator('.fu-chart')).toHaveCount(0);
});

test('a missed hand is shown in its groups with every line, and comes back', async ({ page }) => {
  await openHands(page);
  const first = await hand(page).innerHTML();
  const { total, sum, lines, groups } = await count(page);
  await press(page, WRONG);

  await expect(page.getByText(`${total} fu, not ${WRONG}`)).toBeVisible();
  await expect(hand(page).getByRole('group')).toHaveCount(groups.length);
  await expect(hand(page).locator('.tile--winning')).toHaveCount(1);
  await expect(working(page).locator('tbody tr')).toHaveCount(lines.length);
  for (const [index, { fu, reason, details }] of lines.entries()) {
    const row = working(page).locator('tbody tr').nth(index);
    await expect(row.getByRole('rowheader')).toHaveText([reason, ...details].join(' '));
    await expect(row.getByRole('cell')).toHaveText(String(fu));
  }
  await expect(working(page).locator('tfoot')).toHaveText(
    `${sum === total ? 'Total' : `${sum}, rounded up`}${total} fu`,
  );
  await expect(left(page)).toHaveText('10 left');
  await continueButton(page).click();
  expect(await hand(page).innerHTML()).not.toBe(first);

  let returned = false;
  for (let remaining = 10; remaining > 0; remaining--) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    returned ||= (await hand(page).innerHTML()) === first;
    await press(page, (await count(page)).total);
  }
  expect(returned).toBe(true);
  await expect(page.getByRole('heading', { name: 'All 10 hands counted' })).toBeFocused();
  await button(page, 'Again').click();
  await expect(left(page)).toHaveText('10 left');
});

test('missed Pinfu tsumo, Seven Pairs, and standard hands follow WWPT order and teach the rules', async ({ page }) => {
  await openHands(page);
  const seen = new Set<string>();
  const missed = new Set<string>();
  for (let remaining = 10; remaining > 0; ) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const id = await hand(page).innerHTML();
    const { total, lines } = await count(page);
    if (missed.has(id)) {
      await press(page, total);
      remaining--;
      continue;
    }
    missed.add(id);
    await press(page, WRONG);
    const headers = await working(page).locator('tbody th').allInnerTexts();
    if (lines[0]!.reason === 'Pinfu tsumo') {
      expect(headers[0]).toContain('The +2 tsumo bonus is waived so Pinfu stays no-fu');
      seen.add('pinfu-tsumo');
    } else if (lines[0]!.reason === 'Seven Pairs') {
      expect(headers[0]).toContain('Fixed, not rounded');
      seen.add('seven-pairs');
    } else if (lines.length > 1) {
      expect(headers[0]).toBe('Base');
      expect(headers[1]).toMatch(/^(Tsumo|Closed ron|Open ron)/);
      expect(headers[2]).toMatch(/wait/);
      expect(headers[3]).toMatch(/pair/i);
      seen.add('wwpt');
    }
    await continueButton(page).click();
  }
  expect([...seen].sort()).toEqual(['pinfu-tsumo', 'seven-pairs', 'wwpt']);
});

test('open hands lie with their groups apart, and every line is shown after a miss', async ({ page }) => {
  await openHands(page);
  const seen = new Set<string>();
  let open = 0;
  for (let remaining = 10; remaining > 0; ) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const id = await hand(page).innerHTML();
    const { total, lines, calls } = await count(page);
    if (calls === 0 || seen.has(id)) {
      await press(page, total);
      remaining--;
      continue;
    }
    seen.add(id);
    open++;
    const groups = hand(page).locator('.called-group');
    await expect(groups).toHaveCount(calls);
    for (const group of await groups.all()) await expect(group.locator('.tile--sideways').first()).toBeVisible();
    // Apart from the tiles held: below them, or well to their right.
    const held = (await hand(page).locator('.fu-hand__winning').boundingBox())!;
    const apart = (await groups.first().boundingBox())!;
    expect(apart.y >= held.y + held.height || apart.x >= held.x + held.width + 8).toBe(true);
    const sideways = await groups.locator('.tile--sideways').count();

    await press(page, WRONG);
    await expect(working(page).locator('tbody tr')).toHaveCount(lines.length);
    for (const [index, { fu, reason, details }] of lines.entries()) {
      const row = working(page).locator('tbody tr').nth(index);
      await expect(row.getByRole('rowheader')).toHaveText([reason, ...details].join(' '));
      await expect(row.getByRole('cell')).toHaveText(String(fu));
    }
    // The called groups stay as they were called.
    await expect(hand(page).locator('.called-group')).toHaveCount(calls);
    await expect(hand(page).locator('.tile--sideways')).toHaveCount(sideways);
    await continueButton(page).click();
  }
  expect(open).toBe(4);
});

test('the arrow keys walk the whole of an open hand, called groups too', async ({ page }) => {
  await openHands(page);
  while ((await count(page)).calls === 0) await press(page, (await count(page)).total);
  // The face-down tiles of a closed Kan have nothing to say.
  const tiles = hand(page).locator('.tile[tabindex]');
  await tiles.first().focus();
  for (let at = 1; at < (await tiles.count()); at++) {
    await page.keyboard.press('ArrowRight');
    await expect(tiles.nth(at)).toBeFocused();
  }
});

test('a round by keyboard', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Fu drill: hands').focus();
  await page.keyboard.press('Enter');

  await expect(entry(page)).toBeFocused();
  // Nothing typed is no answer, and only digits are taken.
  await page.keyboard.press('Enter');
  await page.keyboard.type('x3-59');
  await expect(entry(page)).toHaveValue('359');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Enter');
  await expect(continueButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  for (let remaining = 10; remaining > 0; remaining--) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    await expect(entry(page)).toBeFocused();
    await page.keyboard.type(String((await count(page)).total));
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'All 10 hands counted' })).toBeFocused();
  // The finished round is not a step back: the road is.
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('typing works from anywhere, and beside the keys on the screen', async ({ page }) => {
  await openHands(page);
  // The page has the focus, as after a press on the cloth.
  await entry(page).evaluate((element) => element.blur());
  await page.keyboard.type('12');
  await expect(entry(page)).toHaveValue('12');
  await button(page, 'Delete').click();
  await button(page, '7').click();
  await expect(entry(page)).toHaveValue('17');
  await expect(entry(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/^\d+ fu, not 17$/)).toBeVisible();
});

test('a double press on OK neither skips the correction nor takes the focus from Continue', async ({ page }) => {
  await openHands(page);
  await button(page, '1').click();
  const first = await hand(page).innerHTML();
  await button(page, 'OK').dblclick();
  await expect(continueButton(page)).toBeFocused();
  await expect(left(page)).toHaveText('10 left');
  await page.keyboard.press('Enter');
  await expect(entry(page)).toBeFocused();
  expect(await hand(page).innerHTML()).not.toBe(first);
});

test('nothing gives the answer away while a question is open', async ({ page }) => {
  await openHands(page);
  for (let remaining = 10; remaining > 0; remaining--) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const { total, kans, calls } = await count(page);
    // Only the Kans and the called groups are groups, as they are at the table.
    await expect(hand(page).getByRole('group')).toHaveCount(kans + calls);
    await expect(working(page)).toHaveCount(0);
    const { words, gaps } = await page.getByRole('main').evaluate((main) => {
      const held = [...main.querySelectorAll('.fu-hand__tiles > .piece')].map((tile) => tile.getBoundingClientRect());
      return {
        words: [
          main.textContent,
          ...[...main.querySelectorAll('*')].flatMap((element) =>
            [...element.attributes].map(({ name, value }) => `${name}=${value}`),
          ),
        ].join(' '),
        gaps: held.slice(1).flatMap((box, index) => (box.y === held[index]!.y ? [box.x - held[index]!.right] : [])),
      };
    });
    // A called tile is said to lie sideways, as it is seen to.
    expect(words.replaceAll(', sideways', '').replaceAll('tile--sideways', '')).not.toMatch(/pinfu|pairs|sequence|triplet|concealed|wait|yaku|ways|title=/i);
    for (const gap of gaps) expect(gap).toBeCloseTo(1, 1);
    await press(page, total);
  }
});

const SIZES = [
  [360, 640],
  [360, 740],
  [640, 360],
  [740, 360],
  [1280, 720],
  // On its side, with the browser's bars showing.
  [560, 320],
  [667, 280],
  [930, 400],
] as const;

test('everything fits, nothing overlaps, and the controls stay put', async ({ page }) => {
  test.slow();
  // A round with the longest hands: three closed Kans, and three groups apart or two with four tiles.
  const longest = (seed: number) => {
    const hands = dealFuHands(createRandom(seed));
    const fourths = (hand: (typeof hands)[number]) =>
      hand.calls.filter(({ type }) => type === 'kan' || type === 'added-kan');
    return (
      hands.some(({ kans }) => kans.length === 3) &&
      hands.some(({ kans, calls }) => calls.length > 0 && kans.length + calls.length === 3) &&
      hands.some((hand) => fourths(hand).some(({ type }) => type === 'added-kan'))
    );
  };
  let seed = 1;
  while (!longest(seed) && seed < 100_000) seed++;
  expect(longest(seed)).toBe(true);
  await page.addInitScript((random) => {
    Math.random = () => random;
  }, (seed + 0.5) / 1_000_000);
  await openHands(page);
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    const place = await entry(page).boundingBox();
    const keys = await button(page, 'OK').boundingBox();
    // Every hand is missed when first asked, then answered.
    const missed = new Set<string>();
    const kans = new Set<number>();
    const apart = new Set<number>();
    const type = async (total: number) => {
      await page.keyboard.type(String(total));
      await page.keyboard.press('Enter');
    };
    for (let remaining = 10; remaining > 0; ) {
      await expect(left(page)).toHaveText(`${remaining} left`);
      expect(await entry(page).boundingBox(), size).toEqual(place);
      expect(await button(page, 'OK').boundingBox(), size).toEqual(keys);
      await expect(button(page, 'OK')).toBeInViewport({ ratio: 1 });
      const id = await hand(page).innerHTML();
      const again = missed.has(id);
      const boxes = () =>
        page.evaluate(() => {
          const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
          const tiles = [...document.querySelectorAll('.fu-hand .tile__box')].map((tile) => tile.getBoundingClientRect());
          return {
            head: rect('.topbar')!.bottom,
            top: Math.min(...tiles.map((tile) => tile.top)),
            bottom: Math.max(...tiles.map((tile) => tile.bottom)),
            sides: [Math.min(...tiles.map((tile) => tile.left)), Math.max(...tiles.map((tile) => tile.right))],
            right: rect('.typed__question')!.right,
            words: rect('.fu-hand p')!,
            say: rect('.typed__say')!,
            other: (rect('.typed__why') ?? rect('.typed__keys'))!,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
      const check = async () => {
        const at = await boxes();
        expect(at.overflow, size).toBe(0);
        expect(at.top, size).toBeGreaterThanOrEqual(at.head);
        expect(at.sides[0], size).toBeGreaterThanOrEqual(0);
        expect(at.sides[1], size).toBeLessThanOrEqual(at.right + 0.5);
        expect(at.words.top, size).toBeGreaterThanOrEqual(at.bottom);
        expect(at.words.height, size).toBeLessThan(30);
        expect(at.say.top, size).toBeGreaterThanOrEqual(at.words.bottom);
        expect(at.say.bottom, size).toBeLessThanOrEqual(height);
        if (at.other.left < at.right) expect(at.other.top, size).toBeGreaterThanOrEqual(at.say.bottom);
      };
      await check();
      if (again) {
        await type((await count(page)).total);
        remaining--;
        continue;
      }
      missed.add(id);
      kans.add(await hand(page).locator('.kan').count());
      apart.add(await hand(page).locator('.kan, .called-group').count());
      await type(WRONG);
      await expect(continueButton(page)).toBeFocused();
      await expect(continueButton(page), size).toBeInViewport({ ratio: 1 });
      await check();
      // The last line can be read, with the hand still in view beside it on a phone on its side.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(working(page).locator('tfoot')).toBeInViewport({ ratio: 1 });
      if (width > height && height < 540) {
        await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
        await check();
      }
      await continueButton(page).click();
    }
    await expect(page.getByRole('heading', { name: 'All 10 hands counted' })).toBeVisible();
    expect(kans).toContain(3);
    expect(apart).toContain(3);
    await page.reload();
  }
});

test('the title of the hands drill is not cut from the bar of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./fu/hands/drill');
  await expect(page.getByRole('heading', { level: 1 }).getByText('Fu drill: hands')).toBeInViewport({ ratio: 1 });
});
