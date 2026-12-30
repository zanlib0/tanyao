/** The opponents' discards, in Family and Riichi. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);

async function open(page: Page, fixed: FixedDeal, level: LevelId = 'riichi') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const own = (page: Page) => page.getByRole('group', { name: 'Discards', exact: true });
const theirs = (page: Page, seat: string) =>
  page.getByRole('group', { name: `${seat}'s discards`, exact: true });
const labels = (page: Page, seat: string) =>
  theirs(page, seat)
    .getByRole('img')
    .evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')));
const newest = (page: Page) => page.locator('.tile--newest');

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

// Seat South, so West, North and East follow. Nothing here can win.
const HOPELESS: FixedDeal = {
  seat: 'south',
  hand: '147m258p369s1234z',
  draws: '5z6z7z',
  opponents: '1m2m3m4p5p6p',
};

test('three land after each discard, by seat, and the next draw is there at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, HOPELESS);
  for (const seat of ['West', 'North', 'East']) {
    await expect(page.locator('.opponents').getByText(seat, { exact: true })).toBeVisible();
    await expect(theirs(page, seat).getByRole('img')).toHaveCount(0);
  }
  await expect(page.locator('.opponents').getByText('South')).toHaveCount(0);
  await expect(page.getByText('17 left', { exact: true })).toBeVisible();

  await drawn(page).click();
  await expect(drawn(page)).toHaveAccessibleName(`${name('6z')}, just drawn`);
  await expect(page.getByText('16 left', { exact: true })).toBeVisible();
  expect(await labels(page, 'West')).toEqual([`${name('1m')}, newest`]);
  expect(await labels(page, 'North')).toEqual([`${name('2m')}, newest`]);
  expect(await labels(page, 'East')).toEqual([`${name('3m')}, newest`]);
  await expect(own(page).getByRole('img')).toHaveCount(1);

  // Only the last three are the newest.
  await drawn(page).click();
  expect(await labels(page, 'West')).toEqual([name('1m'), `${name('4p')}, newest`]);
  await expect(newest(page)).toHaveCount(3);
  await expect(page.locator('main > [aria-live]').first()).toHaveText(
    `Discarded ${name('6z')}. West ${name('4p')}. North ${name('5p')}. East ${name('6p')}. ` +
      `Drew ${name('7z')}. 15 draws left.`,
  );
});

test("each opponent's discards are one tab stop, walked with the arrows", async ({ page }) => {
  await open(page, HOPELESS);
  await drawn(page).click();
  await drawn(page).click();
  const west = theirs(page, 'West').getByRole('img');
  await west.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(west.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(theirs(page, 'North').getByRole('img').first()).toBeFocused();
});

test('the feedback counts them once they have landed, and so does the review', async ({ page }) => {
  // Ready on 3s and 6s: the first three discards take away three 3s, unseen until then.
  // With no yaku, none of them is a missed Ron.
  await open(page, {
    seat: 'south',
    hand: '111m456p789s45s99p',
    draws: '5z7z',
    opponents: '333s',
    doraIndicators: '1m',
  });
  await drawn(page).click();
  await drawn(page).click();
  while (await drawn(page).isVisible()) await drawn(page).click();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  const rows = page.getByRole('dialog', { name: 'Discards' }).locator('.row__button');
  await expect(rows.nth(0)).toHaveAccessibleName(`Turn 1, ${name('5z')}, 8 useful tiles, best`);
  await expect(rows.nth(1)).toHaveAccessibleName(`Turn 2, ${name('7z')}, 5 useful tiles, best`);
});

test('the same seed lays down the same discards', async ({ page }) => {
  const run = async () => {
    await page.goto('./?level=riichi&seed=123');
    for (let turn = 0; turn < 3; turn++) await drawn(page).click();
    await expect(page.locator('.river--opponent').getByRole('img')).toHaveCount(9);
    return page
      .locator('.river--opponent .tile')
      .evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')));
  };
  expect(await run()).toEqual(await run());
});

test('presses land while the tiles are still on their way', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, HOPELESS);
  // Pressed again as soon as each draw is shown, long before anything has landed.
  await page.evaluate(async () => {
    for (let turn = 0; turn < 4; turn++) {
      document.querySelector<HTMLElement>('.hand .tile--drawn')!.click();
      await new Promise(requestAnimationFrame);
    }
  });
  await expect(page.locator('.river--opponent .tile')).toHaveCount(12);
  await expect(own(page).getByRole('img')).toHaveCount(4);
});

test('they travel from the wall, and with reduced motion are simply there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, HOPELESS);
  const moving = () =>
    page.evaluate(() => {
      document.querySelector<HTMLElement>('.hand .tile--drawn')!.click();
      return new Promise<number>((done) =>
        requestAnimationFrame(() =>
          done(
            [...document.querySelectorAll('.river--opponent .tile--newest .tile__box')].filter(
              (box) => box.getAnimations().length > 0,
            ).length,
          ),
        ),
      );
    });
  expect(await moving()).toBe(3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await moving()).toBe(0);
  await expect(newest(page)).toHaveCount(3);
});

for (const [width, height] of [[360, 740], [360, 640], [740, 360], [1280, 720]] as const) {
  test(`with 51 on the table everything is in reach at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, HOPELESS);
    for (let turn = 1; turn < 18; turn++) await drawn(page).click();
    await expect(page.getByText('Last draw', { exact: true })).toBeVisible();
    await expect(page.locator('.river--opponent .tile')).toHaveCount(51);
    // Every tile and call on the screen, with nothing on top of it.
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('.rivers .tile, .hand .tile, .actions .button')].filter((element) => {
        const box = element.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !top || !element.contains(top);
      }).length,
    );
    expect(hidden).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    // The last discard ends the hand.
    await drawn(page).click();
    await expect(page.locator('.result__title')).toHaveText('Out of draws');
  });
}

test('in Family they are called by position, each where it says, with no winds', async ({ page }) => {
  await open(page, { hand: '147m258p369s1p567z', draws: '6z7z', opponents: '1m2m3m' }, 'family');
  const names = page.locator('.opponents .rivers__name');
  await expect(names).toHaveText(['Left', 'Across', 'Right']);
  await expect(page.getByRole('group', { name: /wind$/ })).toHaveCount(0);
  await drawn(page).click();
  // The right-hand one plays first, then across, then left.
  for (const [seat, tile] of [['on the right', '1m'], ['across', '2m'], ['on the left', '3m']]) {
    const river = page.getByRole('group', { name: `Discards ${seat}`, exact: true });
    await expect(river.getByRole('img')).toHaveAccessibleName(`${name(tile!)}, newest`);
  }
  await expect(page.locator('main > [aria-live]').first()).toContainText(
    `Right ${name('1m')}. Across ${name('2m')}. Left ${name('3m')}.`,
  );
  await expect(page.locator('main')).not.toContainText(/\b(East|South|West|North)\b/);
  await expect(page.getByText('15 left', { exact: true })).toBeVisible();
});

for (const level of ['baby', 'junior'] as const) {
  test(`${level} has none`, async ({ page }) => {
    await page.goto(`./?level=${level}&seed=1`);
    await drawn(page).click();
    await expect(own(page).getByRole('img')).toHaveCount(1);
    await expect(page.locator('.opponents, .tile--newest')).toHaveCount(0);
  });
}

test.describe('the Kan choice after fast play', () => {
  const KANS: FixedDeal = { hand: '1111z2222z47m258p' };

  /** Whether each choice takes a press all over, and not a tile lying on it. */
  const uncovered = (page: Page) =>
    page.locator('.actions--choose button').evaluateAll((all) =>
      all.map((button) => {
        const box = button.getBoundingClientRect();
        return [0.15, 0.5, 0.85].every((down) =>
          [0.2, 0.5, 0.8].every((across) =>
            button.contains(
              document.elementFromPoint(box.x + box.width * across, box.y + box.height * down),
            ),
          ),
        );
      }),
    );

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 360 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, KANS);
    // Each press comes while the last tiles are still on their way.
    await page.evaluate(async () => {
      for (let turn = 0; turn < 14; turn++) {
        document.querySelector<HTMLElement>('.hand .tile--drawn')!.click();
        await new Promise((done) => setTimeout(done, 100));
      }
    });
  });

  test('no tile stays raised once it has landed', async ({ page }) => {
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 10_000 })
      .toBe(0);
    const raised = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLElement>('[data-piece]')].filter(
          (piece) =>
            piece.style.zIndex || piece.querySelector<HTMLElement>('.tile__box')!.style.pointerEvents,
        ).length,
    );
    expect(raised).toBe(0);
    await page.getByRole('button', { name: 'Kan', exact: true }).click();
    expect(await uncovered(page)).toEqual([true, true, true]);
    const first = page.getByRole('button', { name: `Kan of ${name('1z')}` });
    await first.click({ position: { x: 20, y: 5 } });
    await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(1);
  });

  test('tiles in flight pass under it, and are raised until they land', async ({ page }) => {
    const flight = await page.evaluate(async () => {
      const press = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
      const frame = () => new Promise(requestAnimationFrame);
      press('.hand .tile--drawn');
      await frame();
      press('.hand .tile--drawn');
      // Long enough for what was cut short to have been told.
      await frame();
      await frame();
      await frame();
      press('.button--kan');
      await frame();
      return [...document.querySelectorAll<HTMLElement>('.river--opponent [data-piece]')]
        .filter((piece) => piece.querySelector('.tile__box')!.getAnimations().length > 0)
        .map((piece) => piece.style.zIndex);
    });
    expect(flight.length).toBeGreaterThanOrEqual(3);
    expect(flight).not.toContain('');
    expect(await uncovered(page)).toEqual([true, true, true]);
  });
});
