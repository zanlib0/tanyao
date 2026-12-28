import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const answers = (page: Page) => page.getByRole('group', { name: 'Answers' }).getByRole('button');
const left = (page: Page) => page.getByRole('status');
const asked = (page: Page) => page.locator('.drill__asked');
const continueButton = (page: Page) => button(page, 'Continue');

const HONOURS = ['East', 'South', 'West', 'North', 'White', 'Green', 'Red'];

/** What the piece on the screen is worth, worked out from what a player can see. */
async function worth(page: Page): Promise<number> {
  const said = (await asked(page).innerText()).replace(/\s+/g, ' ').trim();
  const labels = await asked(page)
    .getByRole('img')
    .evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')!));
  const [first] = labels.map((label) => /\((.+)\)/.exec(label)?.[1]);
  const outside = ['1', '9', ...HONOURS].includes(first!);

  if (said.startsWith('Sequence')) return 0;
  if (said.startsWith('Closed Kan')) return outside ? 32 : 16;
  if (said.startsWith('Open Kan')) return outside ? 16 : 8;
  if (said.startsWith('Open triplet')) return outside ? 4 : 2;
  if (said.startsWith('Triplet')) return (said.includes('Completed by Ron') ? 2 : 4) * (outside ? 2 : 1);
  if (said.startsWith('Pair')) {
    const [, seat, round] = /Seat (\w+), round (\w+)/.exec(said)!;
    if (['White', 'Green', 'Red'].includes(first!)) return 2;
    return (first === seat ? 2 : 0) + (first === round ? 2 : 0);
  }
  expect(said).toMatch(/^Wait/);
  const held = labels.slice(0, -1).map((label) => Number(/\((\d)\)/.exec(label)![1]));
  if (held.length === 1) return 2;
  const twoSided = held[1]! - held[0]! === 1 && held[0] !== 1 && held[1] !== 9;
  return twoSided ? 0 : 2;
}

async function openDrill(page: Page) {
  await page.goto('./');
  await button(page, 'Fu').click();
  await expect(page.getByRole('heading', { name: 'Fu', level: 1 })).toBeFocused();
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('a missed piece is explained, comes back, and the round ends when all are right', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Start').click();
  await expect(answers(page)).toHaveText(['0', '2', '4', '8', '16', '32']);
  await expect(left(page)).toHaveText('20 left');

  const first = await asked(page).innerHTML();
  const right = await worth(page);
  const wrong = right === 8 ? 16 : 8;
  await button(page, String(wrong)).click();
  await expect(page.getByText(`${right} fu, not ${wrong}`)).toBeVisible();
  await expect(page.locator('.drill__mnemonic').first()).not.toBeEmpty();
  await expect(page.locator('[data-right]')).toHaveText(String(right));
  await expect(left(page)).toHaveText('20 left');
  await continueButton(page).click();
  expect(await asked(page).innerHTML()).not.toBe(first);

  let returned = false;
  for (let count = 20; count > 0; count--) {
    await expect(left(page)).toHaveText(`${count} left`);
    returned ||= (await asked(page).innerHTML()) === first;
    await button(page, String(await worth(page))).click();
  }
  expect(returned).toBe(true);
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
  await button(page, 'Again').click();
  await expect(left(page)).toHaveText('20 left');
});

test('a missed triplet completed by Ron is said not to be concealed', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Start').click();
  for (let count = 20; !(await asked(page).innerText()).includes('Completed by Ron'); count--) {
    await button(page, String(await worth(page))).click();
    await expect(left(page)).toHaveText(`${count - 1} left`);
  }
  await button(page, '32').click();
  await expect(page.getByText('Completed by Ron, so not concealed')).toBeVisible();
});

test('a round by keyboard, typing each amount', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Fu').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(button(page, 'Start')).toBeFocused();
  await page.keyboard.press('Enter');

  // No answer begins with these.
  await page.keyboard.type('579');
  await expect(left(page)).toHaveText('20 left');
  // The first digit alone is not an answer yet.
  await page.keyboard.press('1');
  await expect(continueButton(page)).toHaveCount(0);

  const wrong = (await worth(page)) === 32 ? '16' : '32';
  await page.keyboard.type(wrong);
  await expect(continueButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'How much fu?' })).toBeFocused();
  for (let count = 20; count > 0; count--) {
    await expect(left(page)).toHaveText(`${count} left`);
    await page.keyboard.type(String(await worth(page)));
  }
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
});

test('nothing gives the answer away while a question is open', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Start').click();
  const main = page.getByRole('main');
  for (let count = 20; count > 0; count--) {
    await expect(left(page)).toHaveText(`${count} left`);
    await expect(page.locator('.drill__say')).toHaveText('How much fu?');
    await expect(main.locator('[title], .tile__name, [data-right], [aria-describedby]')).toHaveCount(0);
    await expect(asked(page)).not.toContainText(/concealed|closed wait|edge|single|two-sided|dragon|\d/i);
    await button(page, String(await worth(page))).click();
  }
});

test('the player can go back at any point, and Back and reload keep to the drill', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Levels').click();
  await expect(button(page, 'Fu')).toBeFocused();

  await button(page, 'Fu').click();
  await button(page, 'Start').click();
  await button(page, 'Back').click();
  await button(page, 'Levels').click();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();

  await page.goForward();
  await page.reload();
  await expect(button(page, 'Start')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('everything fits, and the answers stay put', async ({ page }) => {
  await page.goto('./');
  for (const [width, height] of [[360, 640], [740, 360], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await fits();
    await button(page, 'Fu').click();
    await fits();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(button(page, 'Start')).toBeInViewport({ ratio: 1 });
    await button(page, 'Start').click();

    // Pieces of every sort, with a miss before each right answer.
    const place = await answers(page).first().boundingBox();
    for (let miss = 0; miss < 20; miss++) {
      const wrong = (await worth(page)) === 0 ? 2 : 0;
      for (const answer of await answers(page).all()) await expect(answer).toBeInViewport({ ratio: 1 });
      await button(page, String(wrong)).click();
      await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
      expect(await answers(page).first().boundingBox()).toEqual(place);
      await fits();
      await continueButton(page).click();
      expect(await answers(page).first().boundingBox()).toEqual(place);
      await button(page, String(await worth(page))).click();
    }
    await button(page, 'Levels').click();
  }
});

test('a missed piece and its correction fit side by side on a phone on its side', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Fu').click();
  const pieceTiles = page.locator('.fu-piece .tile');
  const correction = page.locator('#drill-answer');
  // The narrowest has the least room beside a Kan, the lowest the least under the header.
  for (const [width, height] of [[576, 352], [740, 280], [667, 320]] as const) {
    await page.setViewportSize({ width, height });
    await button(page, 'Start').click();
    const place = (await answers(page).first().boundingBox())!;
    // Every piece is missed when first asked, the Kans among them, then answered.
    const missed = new Set<string>();
    let kans = 0;
    for (let remaining = 20; remaining > 0; ) {
      await expect(left(page)).toHaveText(`${remaining} left`);
      const piece = await asked(page).innerHTML();
      if (missed.has(piece)) {
        await button(page, String(await worth(page))).click();
        remaining--;
        continue;
      }
      missed.add(piece);
      if ((await pieceTiles.count()) === 4) kans++;
      await button(page, (await worth(page)) === 0 ? '2' : '0').click();
      await expect(continueButton(page)).toBeFocused();
      await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
      // Nor has focus scrolled the piece under the header.
      expect(await answers(page).first().boundingBox()).toEqual(place);
      // Tiles, then the correction, then the answers, with nothing over anything else.
      const tile = (await pieceTiles.last().boundingBox())!;
      for (const part of [continueButton(page), correction]) {
        const box = (await part.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(tile.x + tile.width);
        expect(box.x + box.width).toBeLessThanOrEqual(place.x);
      }
      await continueButton(page).click();
    }
    expect(kans).toBeGreaterThan(0);
    await page.reload();
  }
});

test('called triplets and open Kans are asked as they lie, and explained after a miss', async ({ page }) => {
  await openDrill(page);
  await button(page, 'Start').click();
  const met = new Map<string, string>();
  // A miss comes back later, so each called piece is missed once and then answered.
  for (let remaining = 20; remaining > 0; ) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const said = (await asked(page).innerText()).trim();
    const piece = await asked(page).innerHTML();
    const right = await worth(page);
    if (!said.startsWith('Open') || met.has(piece)) {
      await button(page, String(right)).click();
      remaining--;
      continue;
    }
    met.set(piece, said);
    // All the tiles of a Kan are face up, unlike a closed one.
    await expect(asked(page).getByRole('img')).toHaveCount(said === 'Open Kan' ? 4 : 3);
    await expect(asked(page).locator('.tile--back')).toHaveCount(0);
    await expect(asked(page).locator('.tile--sideways')).toHaveCount(1);
    await button(page, '0').click();
    await expect(page.getByText(`${right} fu, not 0`)).toBeVisible();
    await expect(page.getByText(new RegExp(`^${said} of `))).toBeVisible();
    await continueButton(page).click();
  }
  expect([...met.values()].sort()).toEqual(['Open Kan', 'Open Kan', 'Open triplet', 'Open triplet']);
});
