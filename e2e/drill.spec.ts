import { expect, test, type Page } from '@playwright/test';
import { answerDrill } from './answerDrill';

const levels = (page: Page) => page.getByRole('list', { name: 'Levels' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const answers = (page: Page) => page.getByRole('group', { name: 'Answers' }).getByRole('button');
const question = (page: Page) => page.getByRole('img', { name: 'Tile to name' });
const asked = (page: Page) => page.locator('.drill__asked img').getAttribute('src');

/** What each tile's art means, as the overview shows it. Read there, before a round. */
async function meanings(page: Page) {
  const rows = await page.locator('.drill__tiles li').evaluateAll((all) =>
    all.map((row) => [
      row.querySelector('img')!.getAttribute('src')!,
      row.querySelector('.drill__meaning')!.textContent!,
      row.querySelector('.drill__mnemonic')?.textContent ?? '',
    ]),
  );
  return new Map(rows.map(([art, meaning, mnemonic]) => [art!, { meaning: meaning!, mnemonic: mnemonic! }]));
}

async function openGuide(page: Page, set = 'Characters') {
  await page.goto('./');
  await button(page, `Tiles: ${set.toLowerCase()}`).click();
  await expect(page.getByRole('heading', { name: set, level: 1 })).toBeFocused();
}

/** From the guide on to its drill. */
const toDrill = (page: Page, set = 'Characters') => button(page, `Next Memory drill: ${set.toLowerCase()}`).click();

/** What the guide shows, then its drill. */
async function openDrill(page: Page, set = 'Characters') {
  await openGuide(page, set);
  const known = await meanings(page);
  await toDrill(page, set);
  await expect(page.getByRole('heading', { name: 'Which tile is this?' })).toBeFocused();
  return known;
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('each guide shows its set with meanings and mnemonics, in order, and no Start', async ({ page }) => {
  await openGuide(page);
  await expect(button(page, 'Start')).toHaveCount(0);
  await expect(page.locator('.drill__meaning')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  await expect(page.getByText('An upside-down 7 with a bar through it.')).toBeVisible();
  await openGuide(page, 'Dragons');
  await expect(page.locator('.drill__meaning')).toHaveText(['White', 'Green', 'Red']);
  // The Red dragon needs no mnemonic, and leaves no gap for one.
  await expect(page.locator('.drill__tiles li').nth(1).locator('.drill__mnemonic')).toHaveCount(1);
  await expect(page.locator('.drill__tiles li').last().locator('span > span:not(.tile *)')).toHaveText(['Red']);
  await openGuide(page, 'Winds');
  await expect(page.locator('.drill__meaning')).toHaveText(['East', 'South', 'West', 'North']);
  await expect(page.getByText('Looks a bit like a backwards N.')).toBeVisible();
});

test('a round by pointer: a missed tile is explained, and returns until it is named', async ({ page }) => {
  const known = await openDrill(page);
  await expect(answers(page)).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

  const first = (await asked(page))!;
  const { meaning, mnemonic } = known.get(first)!;
  const wrong = meaning === '1' ? '2' : '1';
  await expect(page.getByText(mnemonic)).toHaveCount(0);
  await button(page, wrong).click();
  await expect(page.getByText(`${meaning}, not ${wrong}`)).toBeVisible();
  await expect(page.getByText(mnemonic)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('9 left');
  await expect(answers(page).first()).toBeDisabled();
  await button(page, 'Continue').click();
  expect(await asked(page)).not.toBe(first);

  let returned = false;
  for (let left = 9; left > 0; left--) {
    await expect(page.getByRole('status')).toHaveText(`${left} left`);
    const art = (await asked(page))!;
    returned ||= art === first;
    await button(page, known.get(art)!.meaning).click();
  }
  expect(returned).toBe(true);
  await expect(page.getByRole('heading', { name: 'All 9 named' })).toBeFocused();

  await button(page, 'Again').click();
  await expect(page.getByRole('status')).toHaveText('9 left');
});

test('a round by keyboard alone, then on to the next stop', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Tiles: winds').focus();
  await page.keyboard.press('Enter');
  const known = await meanings(page);
  const order = [...known.values()].map(({ meaning }) => meaning);
  await button(page, 'Next Memory drill: winds').focus();
  await page.keyboard.press('Enter');
  await expect(answers(page)).toHaveText(order);

  // Not an answer in this set.
  await page.keyboard.press('9');
  await expect(question(page)).toBeVisible();

  const key = async () => order.indexOf(known.get((await asked(page))!)!.meaning) + 1;
  await page.keyboard.press(String(((await key()) % 4) + 1));
  await expect(button(page, 'Continue')).toBeFocused();
  // The number keys wait for the player to continue.
  await page.keyboard.press(String(await key()));
  await expect(page.getByRole('status')).toHaveText('4 left');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Which tile is this?' })).toBeFocused();

  // The answers can be reached with Tab too.
  await page.keyboard.press('Tab');
  await expect(answers(page).first()).toBeFocused();
  for (let left = 4; left > 0; left--) {
    await expect(page.getByRole('status')).toHaveText(`${left} left`);
    await page.keyboard.press(String(await key()));
  }
  await expect(page.getByRole('heading', { name: 'All 4 named' })).toBeFocused();
  // Past Again, the way on comes first.
  await page.keyboard.press('Tab');
  await expect(button(page, 'Again')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Playing Riichi')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Riichi', level: 1 })).toBeFocused();
});

test('the last tile left comes straight back when missed', async ({ page }) => {
  const known = await openDrill(page, 'Dragons');
  for (let left = 3; left > 1; left--) {
    await expect(page.getByRole('status')).toHaveText(`${left} left`);
    await button(page, known.get((await asked(page))!)!.meaning).click();
  }
  const last = (await asked(page))!;
  const { meaning } = known.get(last)!;
  await button(page, meaning === 'Red' ? 'White' : 'Red').click();
  await button(page, 'Continue').click();
  expect(await asked(page)).toBe(last);
  await button(page, meaning).click();
  await expect(page.getByRole('heading', { name: 'All 3 named' })).toBeVisible();
});

test('a missed Red dragon is named, with no mnemonic', async ({ page }) => {
  const known = await openDrill(page, 'Dragons');
  while (known.get((await asked(page))!)!.meaning !== 'Red') {
    await button(page, known.get((await asked(page))!)!.meaning).click();
  }
  await button(page, 'White').click();
  await expect(page.locator('#drill-answer > *')).toHaveText(['Red, not White']);
});

test('nothing gives the answer away while a question is open', async ({ page }) => {
  const known = await openDrill(page);
  const tile = question(page);
  const main = page.getByRole('main');
  const before = await main.evaluate((element) => element.innerHTML);

  await tile.hover();
  // Long enough for a name, and for a long press.
  await tile.evaluate((element) => {
    (element as HTMLElement).focus();
    element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
  });
  await page.waitForTimeout(700);
  expect(await main.evaluate((element) => element.innerHTML)).toBe(before);

  await expect(main.locator('[title], .tile__name, [data-right]')).toHaveCount(0);
  for (const { mnemonic } of known.values()) await expect(page.getByText(mnemonic)).toHaveCount(0);
  // Every tile sounds the same.
  await expect(main.getByRole('img')).toHaveCount(1);
  await expect(main.locator('.tile img')).toHaveAttribute('alt', '');
});

test('the shape in a mnemonic is traced over its tile, before a round and after a miss', async ({ page }) => {
  const traced = { Characters: ['4', '5', '6', '7', '8', '9'], Dragons: [], Winds: ['East', 'West', 'North'] };
  const tracing = page.locator('.drill__asked .tile__tracing');
  for (const [set, expected] of Object.entries<string[]>(traced)) {
    await openGuide(page, set);
    const rows = page.locator('.drill__tiles li').filter({ has: page.locator('.tile__tracing') });
    await expect(rows.locator('.drill__meaning')).toHaveText(expected);

    const known = await meanings(page);
    await toDrill(page, set);
    // Each tile is missed when first asked, then named.
    const missed = new Set<string>();
    for (let left = known.size; left > 0; ) {
      await expect(page.getByRole('status')).toHaveText(`${left} left`);
      await expect(question(page)).toBeVisible();
      await expect(tracing).toHaveCount(0);
      const art = (await asked(page))!;
      const { meaning } = known.get(art)!;
      if (missed.has(art)) {
        await button(page, meaning).click();
        left--;
        continue;
      }
      missed.add(art);
      await answers(page).filter({ hasNotText: meaning }).first().click();
      await expect(button(page, 'Continue')).toBeVisible();
      await expect(tracing).toHaveCount(expected.includes(meaning) ? 1 : 0);
      await button(page, 'Continue').click();
    }
    await expect(page.getByRole('heading', { name: `All ${known.size} named` })).toBeVisible();
  }
});

test('a tracing lies exactly over the art, in full view on a tile large enough to read it', async ({ page }) => {
  await openGuide(page);
  const check = async () => {
    const tiles = await page.locator('.tile:has(.tile__tracing)').evaluateAll((all) =>
      all.map((tile) => {
        const box = (selector: string) => {
          const { x, y, width, height } = tile.querySelector(selector)!.getBoundingClientRect();
          return { x, y, width, height };
        };
        return { art: box('.tile__art'), tracing: box('.tile__tracing'), width: tile.getBoundingClientRect().width };
      }),
    );
    expect(tiles.length).toBeGreaterThan(0);
    for (const { art, tracing, width } of tiles) {
      for (const side of ['x', 'y', 'width', 'height'] as const) expect(tracing[side]).toBeCloseTo(art[side], 1);
      expect(width).toBeGreaterThanOrEqual(100);
    }
  };
  const sizes = [[360, 640], [360, 740], [640, 360], [740, 360], [740, 300], [740, 280], [667, 320], [1280, 720]] as const;
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await check();
    const known = await meanings(page);
    await toDrill(page);
    // Name the tiles without a tracing until one with a tracing is asked.
    let left = known.size;
    for (;;) {
      await expect(page.getByRole('status')).toHaveText(`${left} left`);
      const { meaning } = known.get((await asked(page))!)!;
      if (Number(meaning) >= 4) break;
      await button(page, meaning).click();
      left--;
    }
    const place = await answers(page).first().boundingBox();
    await button(page, '1').click();
    await expect(button(page, 'Continue')).toBeFocused();
    await expect(button(page, 'Continue')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#drill-answer')).toBeInViewport({ ratio: 1 });
    await check();
    // Focus on Continue must not scroll the tile under the header, which stays at the top.
    const header = (await page.locator('.topbar').boundingBox())!;
    const tile = (await page.locator('.drill__asked .tile').boundingBox())!;
    expect(tile.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(tile.y + tile.height).toBeLessThanOrEqual(height);
    expect(await answers(page).first().boundingBox()).toEqual(place);
    await openGuide(page);
  }
});

test('the arrow leaves a round for the road, at the stop it was opened from', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Memory drill: characters').click();
  await button(page, 'Levels').click();
  await expect(levels(page)).toBeVisible();
  await expect(button(page, 'Memory drill: characters')).toBeFocused();
});

test('everything fits, and the answers stay put', async ({ page }) => {
  const fits = async (width: number) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for (const set of ['Characters', 'Dragons', 'Winds']) {
    for (const [width, height] of [[360, 640], [740, 360], [1280, 720]] as const) {
      await page.setViewportSize({ width, height });
      await openGuide(page, set);
      await fits(width);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(button(page, `Next Memory drill: ${set.toLowerCase()}`)).toBeInViewport({ ratio: 1 });

      const known = await meanings(page);
      await toDrill(page, set);
      const { meaning } = known.get((await asked(page))!)!;
      const place = await answers(page).first().boundingBox();
      for (const answer of await answers(page).all()) await expect(answer).toBeInViewport({ ratio: 1 });
      await answers(page).filter({ hasNotText: meaning }).first().click();
      await expect(button(page, 'Continue')).toBeInViewport({ ratio: 1 });
      expect(await answers(page).first().boundingBox()).toEqual(place);
      await fits(width);
      await button(page, 'Continue').click();
      await answerDrill(page);
      await expect(button(page, 'Again')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.next-stop')).toBeInViewport({ ratio: 1 });
      await fits(width);
    }
  }
});

test('the answers stay put under the longest corrections, those of the dragons', async ({ page }) => {
  for (const [width, height] of [[360, 640], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await openGuide(page, 'Dragons');
    const known = await meanings(page);
    await toDrill(page, 'Dragons');
    const place = await answers(page).first().boundingBox();
    // Every tile missed once, so that each correction is seen.
    const missed = new Set<string>();
    while (missed.size < known.size) {
      const art = (await asked(page))!;
      const { meaning } = known.get(art)!;
      if (missed.has(art)) {
        await answers(page).filter({ hasText: meaning }).click();
        continue;
      }
      missed.add(art);
      await answers(page).filter({ hasNotText: meaning }).first().click();
      expect(await answers(page).first().boundingBox(), `${meaning} at ${width}`).toEqual(place);
      await button(page, 'Continue').click();
    }
  }
});
