import { expect, test, type Page } from '@playwright/test';
import {
  ALL_KINDS,
  countFuHand,
  createRandom,
  dealFuHands,
  layFuHand,
  tileName,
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

/** The hand on the screen, counted from what a player can see. */
async function count(page: Page): Promise<FuHandCount & { kans: number }> {
  const [said, tiles, kans] = await page.locator('.fu-hand').evaluate((element) => {
    const names = (selector: string) =>
      [...element.querySelectorAll(selector)].map((tile) => tile.getAttribute('aria-label')!);
    return [
      element.querySelector('p')!.textContent!,
      names('.tile:not(.kan .tile)'),
      names('.kan .piece:first-child .tile'),
    ] as const;
  });
  const [, won, seat] = /^(Self-draw|Ron) Seat (\w+), round East$/.exec(said)!;
  const winning = tiles.at(-1)!;
  expect(winning).toContain(', winning tile');
  const counted = countFuHand(
    layFuHand(
      tiles.slice(0, -1).map(kindNamed),
      kindNamed(winning.replace(', winning tile', '')),
      kans.map(kindNamed),
      won === 'Ron' ? 'ron' : 'self-draw',
      seat!.toLowerCase() as Wind,
    ),
  )!;
  return { ...counted, kans: kans.length };
}

async function openHands(page: Page) {
  await page.goto('./');
  await button(page, 'Fu').click();
  await button(page, 'Hands').click();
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

test('Hands opens without playing Pieces, and says what is asked', async ({ page }) => {
  await openHands(page);
  await expect(button(page, 'Hands')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('All are closed, with Riichi.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(4);
  await button(page, 'Start').click();
  await expect(left(page)).toHaveText('10 left');
  await expect(hand(page)).toBeVisible();
});

test('a missed hand is shown in its groups with every line, and comes back', async ({ page }) => {
  await openHands(page);
  await button(page, 'Start').click();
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
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
  await expect(button(page, 'Hands')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Again').click();
  await expect(left(page)).toHaveText('10 left');
});

test('a round by keyboard', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Fu').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab'); // Start
  await page.keyboard.press('Tab'); // Pieces
  await page.keyboard.press('Tab');
  await expect(button(page, 'Hands')).toBeFocused();
  await page.keyboard.press('Enter');
  await button(page, 'Start').focus();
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
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
  // The finished round is not a step back: the picker is.
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('typing works from anywhere, and beside the keys on the screen', async ({ page }) => {
  await openHands(page);
  await button(page, 'Start').click();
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
  await button(page, 'Start').click();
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
  await button(page, 'Start').click();
  for (let remaining = 10; remaining > 0; remaining--) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const { total, kans } = await count(page);
    // Only the Kans are groups, as they are at the table.
    await expect(hand(page).getByRole('group')).toHaveCount(kans);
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
    expect(words).not.toMatch(/pinfu|pairs|sequence|triplet|concealed|wait|yaku|ways|title=/i);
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
  // A round with hands of every length, from no Kan to three.
  const kansIn = (seed: number) => new Set(dealFuHands(createRandom(seed)).map(({ kans }) => kans.length));
  let seed = 1;
  while (kansIn(seed).size < 4) seed++;
  await page.addInitScript((random) => {
    Math.random = () => random;
  }, (seed + 0.5) / 1_000_000);
  await openHands(page);
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    await button(page, 'Start').click();
    const place = await entry(page).boundingBox();
    const keys = await button(page, 'OK').boundingBox();
    // Every hand is missed when first asked, then answered.
    const missed = new Set<string>();
    const kans = new Set<number>();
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
      await type(WRONG);
      await expect(continueButton(page)).toBeFocused();
      await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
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
    await expect(page.getByRole('heading', { name: 'All counted' })).toBeVisible();
    expect(kans.size).toBe(4);
    await page.reload();
    await button(page, 'Hands').click();
  }
});
