import { expect, test, type Page } from '@playwright/test';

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
      row.querySelector('.drill__mnemonic')!.textContent!,
    ]),
  );
  return new Map(rows.map(([art, meaning, mnemonic]) => [art!, { meaning: meaning!, mnemonic: mnemonic! }]));
}

async function openDrill(page: Page) {
  await page.goto('./');
  await button(page, 'Tiles').click();
  await expect(page.getByRole('heading', { name: 'Tiles', level: 1 })).toBeFocused();
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('each set is shown with its meanings and mnemonics, in order', async ({ page }) => {
  await openDrill(page);
  await expect(page.locator('.drill__meaning')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  await expect(page.getByText('An upside-down 7 with a bar through it.')).toBeVisible();
  await button(page, 'Winds and Green').click();
  await expect(button(page, 'Winds and Green')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.drill__meaning')).toHaveText(['East', 'South', 'West', 'North', 'Green']);
  await expect(page.getByText('Looks a bit like a backwards N.')).toBeVisible();
});

test('a round by pointer: a missed tile is explained, and returns until it is named', async ({ page }) => {
  await openDrill(page);
  const known = await meanings(page);
  await button(page, 'Start').click();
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

test('a round by keyboard alone, then on to the other set', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Tiles').focus();
  await page.keyboard.press('Enter');
  await button(page, 'Winds and Green').focus();
  await page.keyboard.press('Space');
  const known = await meanings(page);
  const order = [...known.values()].map(({ meaning }) => meaning);
  await button(page, 'Start').focus();
  await page.keyboard.press('Enter');
  await expect(answers(page)).toHaveText(order);

  // Not an answer in this set.
  await page.keyboard.press('9');
  await expect(question(page)).toBeVisible();

  const key = async () => order.indexOf(known.get((await asked(page))!)!.meaning) + 1;
  await page.keyboard.press(String(((await key()) % 5) + 1));
  await expect(button(page, 'Continue')).toBeFocused();
  // The number keys wait for the player to continue.
  await page.keyboard.press(String(await key()));
  await expect(page.getByRole('status')).toHaveText('5 left');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Which tile is this?' })).toBeFocused();

  // The answers can be reached with Tab too.
  await page.keyboard.press('Tab');
  await expect(answers(page).first()).toBeFocused();
  for (let left = 5; left > 0; left--) {
    await expect(page.getByRole('status')).toHaveText(`${left} left`);
    await page.keyboard.press(String(await key()));
  }
  await expect(page.getByRole('heading', { name: 'All 5 named' })).toBeFocused();
  await button(page, 'Characters').click();
  await button(page, 'Start').click();
  await expect(answers(page)).toHaveCount(9);
});

test('the last tile left comes straight back when missed', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Winds and Green').click();
  const known = await meanings(page);
  await button(page, 'Start').click();
  for (let left = 5; left > 1; left--) {
    await expect(page.getByRole('status')).toHaveText(`${left} left`);
    await button(page, known.get((await asked(page))!)!.meaning).click();
  }
  const last = (await asked(page))!;
  const { meaning } = known.get(last)!;
  await button(page, meaning === 'East' ? 'West' : 'East').click();
  await button(page, 'Continue').click();
  expect(await asked(page)).toBe(last);
  await button(page, meaning).click();
  await expect(page.getByRole('heading', { name: 'All 5 named' })).toBeVisible();
});

test('nothing gives the answer away while a question is open', async ({ page }) => {
  await openDrill(page);
  const known = await meanings(page);
  await button(page, 'Start').click();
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
  await openDrill(page);
  const traced = { Characters: ['4', '5', '6', '7', '8', '9'], 'Winds and Green': ['East', 'West', 'North'] };
  const tracing = page.locator('.drill__asked .tile__tracing');
  for (const [set, expected] of Object.entries(traced)) {
    await button(page, set).click();
    const rows = page.locator('.drill__tiles li').filter({ has: page.locator('.tile__tracing') });
    await expect(rows.locator('.drill__meaning')).toHaveText(expected);

    const known = await meanings(page);
    await button(page, 'Start').click();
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
  // Without the tile settling into place, so that it can be measured at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDrill(page);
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
    await button(page, 'Start').click();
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
    const header = (await page.locator('.drill__head').boundingBox())!;
    const tile = (await page.locator('.drill__asked .tile').boundingBox())!;
    expect(tile.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(tile.y + tile.height).toBeLessThanOrEqual(height);
    expect(await answers(page).first().boundingBox()).toEqual(place);
    await page.reload();
  }
});

test('the player can go back at any point, and Back and reload keep to the drill', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Levels').click();
  await expect(levels(page)).toBeVisible();
  await expect(button(page, 'Tiles')).toBeFocused();

  await button(page, 'Tiles').click();
  await button(page, 'Start').click();
  await button(page, 'Levels').click();
  await expect(levels(page)).toBeVisible();

  await page.goForward();
  await button(page, 'Start').click();
  await page.goBack();
  await expect(levels(page)).toBeVisible();

  await page.goForward();
  await page.reload();
  await expect(button(page, 'Start')).toBeVisible();
  await page.goBack();
  // The drill does not stand in for the basics.
  await button(page, '1. Baby').click();
  await expect(page.getByRole('heading', { name: 'Basics' })).toBeVisible();
});

test('everything fits, and the answers stay put', async ({ page }) => {
  await openDrill(page);
  const fits = async (width: number) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for (const set of ['Characters', 'Winds and Green']) {
    for (const [width, height] of [[360, 640], [740, 360], [1280, 720]] as const) {
      await page.setViewportSize({ width, height });
      await button(page, set).click();
      await fits(width);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(button(page, 'Start')).toBeInViewport({ ratio: 1 });

      const known = await meanings(page);
      await button(page, 'Start').click();
      const { meaning } = known.get((await asked(page))!)!;
      const place = await answers(page).first().boundingBox();
      for (const answer of await answers(page).all()) await expect(answer).toBeInViewport({ ratio: 1 });
      await answers(page).filter({ hasNotText: meaning }).first().click();
      await expect(button(page, 'Continue')).toBeInViewport({ ratio: 1 });
      expect(await answers(page).first().boundingBox()).toEqual(place);
      await fits(width);
      await page.reload();
    }
  }
});
