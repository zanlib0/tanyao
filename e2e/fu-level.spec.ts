/** Tiles that stand on one row stand level, however a group of them was called. */
import { expect, test, type Page } from '@playwright/test';
import { createRandom, dealFuHands, dealFuPieces, type FuHand } from '../src/rules';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const SIZES = [
  [360, 740],
  [740, 360],
  [1280, 720],
] as const;

/**
 * The rows of tiles whose bottoms differ. The added tile of an added Kan sticks
 * out beyond its row, and the winning tile of a hand in its groups stands proud.
 * The dead wall makes rows of its own: it can stand beside the table.
 */
const uneven = (page: Page) =>
  page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.tile')]
      .filter((tile) => !tile.matches('.added-kan > .tile:first-child, .added-kan > .piece:first-child > .tile, .reveal .tile--winning'))
      .map((tile) => ({
        name: tile.getAttribute('aria-label'),
        dead: tile.closest('.dead-wall') !== null,
        box: tile.querySelector('.tile__box')!.getBoundingClientRect(),
      }))
      .filter(({ box }) => box.height > 0)
      .sort((a, b) => a.box.top - b.box.top);
    const rows: (typeof tiles)[] = [];
    for (const dead of [true, false]) {
      let bottom = -Infinity;
      for (const tile of tiles.filter((each) => each.dead === dead)) {
        if (tile.box.top >= bottom) rows.push([]);
        rows.at(-1)!.push(tile);
        bottom = Math.max(bottom, tile.box.bottom);
      }
    }
    return rows.flatMap((row) => {
      const bottoms = row.map(({ box }) => box.bottom);
      return Math.max(...bottoms) - Math.min(...bottoms) < 0.5
        ? []
        : [row.map(({ name, box }) => `${name} ${box.bottom.toFixed(1)}`).join('; ')];
    });
  });

/** Starts the round that this seed deals. */
async function start(page: Page, path: string, seed: number) {
  // Before the page, whose round is dealt as it opens. The last of these scripts wins.
  await page.addInitScript((random) => {
    Math.random = () => random;
  }, (seed + 0.5) / 1_000_000);
  await page.goto(path);
}

/** What a round of whole hands has to show. */
function shownBy(hands: readonly FuHand[]): string[] {
  return hands.flatMap(({ kans, calls }) => {
    const fourths = calls.filter(({ type }) => type === 'kan' || type === 'added-kan').length;
    return [
      ...calls.map(({ type, from }) => `${type} from ${from}`),
      ...(calls.length > 0 && kans.length + fourths >= 3 ? ['open with three Kans'] : []),
      ...(calls.length > 0 && kans.length > 0 ? ['closed Kan beside a call'] : []),
    ];
  });
}

/** Every kind of call from every player a Chii or the rest can come from. */
const CALLS = [
  'chii from left',
  ...['pon', 'kan', 'added-kan'].flatMap((type) => ['left', 'across', 'right'].map((from) => `${type} from ${from}`)),
];

/** The first seeds that together show all of `wanted`, after the ones given. */
function seedsShowing(wanted: readonly string[], shown: (seed: number) => string[], given: number[] = []) {
  const seeds = [...given];
  const missing = new Set(wanted);
  for (const seed of given) for (const each of shown(seed)) missing.delete(each);
  for (let seed = 1; missing.size > 0 && seed < 20_000; seed++) {
    const found = shown(seed).filter((each) => missing.has(each));
    if (found.length === 0) continue;
    seeds.push(seed);
    for (const each of found) missing.delete(each);
  }
  expect([...missing]).toEqual([]);
  return seeds;
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('every hand is level, asked and after a miss', async ({ page }) => {
  test.slow();
  const seeds = seedsShowing(
    [...CALLS, 'open with three Kans', 'closed Kan beside a call'],
    (seed) => shownBy(dealFuHands(createRandom(seed))),
    [1300],
  );
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const seed of seeds) {
      await start(page, './fu/hands/drill', seed);
      // What each hand missed comes to.
      const totals = new Map<string, string>();
      for (let remaining = 10; remaining > 0; ) {
        await expect(page.getByRole('status')).toHaveText(`${remaining} left`);
        const hand = await page.locator('.fu-hand').innerHTML();
        const total = totals.get(hand);
        if (total === undefined) expect.soft(await uneven(page), `${width}px, seed ${seed}, asked`).toEqual([]);
        await page.keyboard.type(total ?? '35');
        await page.keyboard.press('Enter');
        if (total !== undefined) {
          remaining--;
          continue;
        }
        const said = await page.locator('.typed__correct').innerText();
        totals.set(hand, /^\d+/.exec(said)![0]);
        expect.soft(await uneven(page), `${width}px, seed ${seed}, missed`).toEqual([]);
        await button(page, 'Continue').click();
      }
    }
  }
});

test('every piece is level, asked and after a miss', async ({ page }) => {
  test.slow();
  const seeds = seedsShowing(
    ['triplet', 'kan'].flatMap((type) => ['left', 'across', 'right'].map((from) => `${type} from ${from}`)),
    (seed) => dealFuPieces(createRandom(seed)).flatMap(({ type, from }) => (from ? [`${type} from ${from}`] : [])),
  );
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const seed of seeds) {
      await start(page, './fu/pieces/drill', seed);
      // Each piece is missed, which shows the next; nothing has to be got right.
      for (let asked = 0; asked < 20; asked++) {
        expect.soft(await uneven(page), `${width}px, seed ${seed}, asked`).toEqual([]);
        await page.keyboard.type('0');
        const next = button(page, 'Continue');
        // Right after all, where the piece is worth nothing.
        if ((await next.count()) === 0) continue;
        expect.soft(await uneven(page), `${width}px, seed ${seed}, missed`).toEqual([]);
        await next.click();
      }
    }
  }
});

test('the groups called in the guides, and the hand of a result, are level', async ({ page }) => {
  await page.addInitScript(
    (hook) => (window.tanyaoTest = hook),
    { deals: [{ hand: '123m456p789s5p', draws: '5p' }] },
  );
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const path of ['./junior', './riichi/kan']) {
      await page.goto(path);
      await expect(page.locator('.called-group').first()).toBeVisible();
      expect.soft(await uneven(page), `${width}px, ${path}`).toEqual([]);
    }
    await page.goto('./?level=baby&seed=1');
    await button(page, 'Win').click();
    await expect(page.locator('.reveal')).toBeVisible();
    expect.soft(await uneven(page), `${width}px, result`).toEqual([]);
  }
});
