/** What is shown at once after a discard or Kan that was not the best. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);
const escape = (text: string) => text.replace(/[()]/g, '\\$&');

async function open(page: Page, fixed: FixedDeal, level: LevelId = 'baby') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
const tile = (page: Page, notation: string) =>
  hand(page).getByRole('button', { name: new RegExp(`^${escape(name(notation))}`) }).first();
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const button = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true });
const discards = (page: Page) => page.getByRole('group', { name: 'Discards' }).getByRole('img');
const flash = (page: Page) => page.locator('.hit');
const marked = (page: Page) => hand(page).locator('.tile--best');
const said = (page: Page) => page.locator('.feedback-said');
const message = (page: Page) => page.getByRole('status');
const winButton = (page: Page) => button(page, 'Win');

/** The names of the tiles marked, sorted. */
const markedNames = (page: Page) =>
  marked(page).evaluateAll((all) =>
    all.map((one) => one.getAttribute('aria-label')!.replace(', just drawn', '')).sort(),
  );
const markedIds = (page: Page) =>
  marked(page).evaluateAll((all) =>
    all.map((one) => one.closest<HTMLElement>('[data-piece]')!.dataset.piece),
  );

async function nothingTold(page: Page) {
  // Long enough for it to have been worked out.
  await page.waitForTimeout(150);
  await expect(flash(page)).toHaveCount(0);
  await expect(page.locator('.tile--best, .tile__mark, .button--missed')).toHaveCount(0);
  await expect(said(page)).toHaveText('');
  await expect(message(page)).not.toContainText('Missed');
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

// Waits on 4s and 7s, six tiles; with the 9p drawn, keeping it instead waits on three.
const SLOWER: FixedDeal = { hand: '123m456p4567s', draws: '9p1m2m3m' };
// Ready, with lone characters to throw back.
const READY: FixedDeal = { hand: '345p666s78s99p', draws: '1m2m3m4m' };
const COMPLETE: FixedDeal = { hand: '345p666s789s9p', draws: '9p1m2m' };

test('nothing is shown before a discard', async ({ page }) => {
  await open(page, COMPLETE);
  await expect(drawn(page)).toBeVisible();
  await nothingTold(page);
  await button(page, 'Riichi').click();
  await button(page, 'Cancel Riichi').click();
  await nothingTold(page);
});

test('a best discard shows nothing', async ({ page }) => {
  await open(page, READY);
  await drawn(page).click();
  await nothingTold(page);
});

test('slower: a flash, and the drawn tile that should have gone is marked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, SLOWER);
  await tile(page, '4s').click();
  await expect(marked(page)).toHaveCount(1);
  await expect(flash(page)).toHaveCount(1);
  await expect(marked(page)).toHaveAccessibleName(name('9p'));
  await expect(marked(page).locator('.tile__mark')).toHaveText('Best');
  await expect(said(page)).toHaveText(`Best was ${name('9p')}`);
  await expect(said(page)).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('.button--missed')).toHaveCount(0);
  // Both go of their own accord.
  await expect(flash(page)).toHaveCount(0);
  await expect(marked(page)).toHaveCount(0, { timeout: 4000 });
  await expect(said(page)).toHaveText('');
});

test('a step back is told too', async ({ page }) => {
  await open(page, { hand: '123m456p4567s', draws: '9p9p1m' });
  await drawn(page).click();
  await tile(page, '5s').click();
  await expect(marked(page)).toHaveCount(1);
  await expect(flash(page)).toHaveCount(1);
});

test('a dead end is told too', async ({ page }) => {
  // Ready on 3s only; after four of them, holding on to it leads nowhere.
  await open(page, { hand: '123m456p99s24s', draws: '3s3s3s3s7m' });
  for (let turn = 1; turn <= 4; turn++) await drawn(page).click();
  await drawn(page).click();
  await expect(marked(page).first()).toBeVisible();
  await expect(flash(page)).toHaveCount(1);
});

test('several best tiles are each marked', async ({ page }) => {
  // Two lone characters either of which can go, and the 9p are a pair to keep.
  await open(page, { hand: '345p666s99p1m9m', draws: '5m' });
  await tile(page, '9p').click();
  await expect(marked(page)).toHaveCount(2);
  expect(await markedNames(page)).toEqual([name('1m'), name('9m')].sort());
  await expect(said(page)).toHaveText(`Best was ${name('1m')} or ${name('9m')}. Split a pair`);
});

test('a tile held several times is marked once', async ({ page }) => {
  // Either 6s would do, and so would the 8s.
  await open(page, { hand: '123m456p4466s', draws: '8s' });
  await tile(page, '1m').click();
  await expect(marked(page)).toHaveCount(2);
  expect(await markedNames(page)).toEqual([name('6s'), name('8s')].sort());
  await expect(hand(page).getByRole('button', { name: name('6s') })).toHaveCount(2);
});

test('a missed win by discard: the Win button and the message', async ({ page }) => {
  await open(page, COMPLETE);
  await drawn(page).click();
  await expect(winButton(page)).toHaveClass(/button--missed/);
  await expect(flash(page)).toHaveCount(1);
  await expect(message(page)).toHaveText('Missed win');
  await expect(marked(page)).toHaveCount(0);
  await expect(winButton(page)).not.toHaveClass(/button--missed/, { timeout: 4000 });
  await expect(message(page)).toHaveText('');
});

test('a missed win by Kan', async ({ page }) => {
  await open(
    page,
    { hand: '1111m23m456p789s9p', draws: '9p4m', replacements: '1s', doraIndicators: '5z' },
    'family',
  );
  await button(page, 'Kan').click();
  await expect(winButton(page)).toHaveClass(/button--missed/);
  await expect(flash(page)).toHaveCount(1);
  await expect(message(page)).toHaveText('Missed win');
});

test('a missed win on the last discard: the flash, then the result', async ({ page }) => {
  await open(page, { hand: '147m258p369s1p' });
  for (let turn = 1; turn <= 29; turn++) await drawn(page).click();
  await nothingTold(page);
  await open(page, { hand: '345p666s789s9p', draws: '1111222233334444555566667777m8m9p' });
  for (let turn = 1; turn <= 29; turn++) await drawn(page).click();
  await drawn(page).click();
  await expect(page.locator('.result__title')).toHaveText('Out of draws');
  await expect(flash(page)).toHaveCount(1);
  await expect(said(page)).toHaveText('Missed win');
});

test('the last discard and discards after Riichi show nothing', async ({ page }) => {
  await open(page, READY);
  await button(page, 'Riichi').click();
  await drawn(page).click();
  await drawn(page).click();
  await nothingTold(page);
});

test('the next move takes the mark away, and a second mistake starts again', async ({ page }) => {
  await open(page, SLOWER);
  await tile(page, '4s').click();
  await expect(marked(page)).toHaveCount(1);
  // A best discard: the mark goes at once.
  await tile(page, '9p').click();
  await expect(marked(page)).toHaveCount(0, { timeout: 1000 });
  await nothingTold(page);
});

test('the mark stays on its tile through the draw, the closing up and a drag', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // The held 1m is the one to go, not the 4p: the gap closes and the drawn tile joins.
  await open(page, { hand: '1m345p666s78s9p', draws: '9p2m' });
  await tile(page, '4p').click();
  await expect(marked(page)).toHaveCount(1);
  await expect(drawn(page)).toHaveAccessibleName(`${name('2m')}, just drawn`);
  const ids = await markedIds(page);
  const names = await markedNames(page);
  const moved = marked(page).first();
  const from = (await moved.boundingBox())!;
  const to = (await hand(page).getByRole('button').nth(6).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  expect(await markedIds(page)).toEqual(ids);
  await page.mouse.up();
  expect((await markedIds(page)).sort()).toEqual([...ids].sort());
  expect(await markedNames(page)).toEqual(names);
  await expect(discards(page)).toHaveCount(1);
});

test('fast discards are all taken, and the newest mistake is the one shown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, { hand: '123m456p4567s', draws: '9p1m2m3m4m5m' });
  const spot = async (notation: string) => {
    const box = (await tile(page, notation).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const last = await drawn(page).boundingBox();
  await page.mouse.click(...(Object.values(await spot('4s')) as [number, number]));
  for (let turn = 0; turn < 4; turn++) {
    await page.mouse.click(last!.x + last!.width / 2, last!.y + last!.height / 2);
  }
  await expect(discards(page)).toHaveCount(5);
  await expect(page.getByText('24 left', { exact: true })).toBeVisible();
  // Two mistakes one after the other.
  await tile(page, '5s').click();
  await tile(page, '6s').click();
  await expect(discards(page)).toHaveCount(7);
  await expect(flash(page)).toHaveCount(1);
  await expect(marked(page).first()).toBeVisible();
});

test('the flash is one pulse under half a second, and takes no presses', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, SLOWER);
  await tile(page, '4s').click();
  const pulse = await flash(page).evaluate((element) => {
    const [animation] = element.getAnimations() as CSSAnimation[];
    const timing = animation!.effect!.getTiming();
    return {
      name: animation!.animationName,
      duration: Number(timing.duration),
      iterations: timing.iterations,
      presses: getComputedStyle(element).pointerEvents,
    };
  });
  expect(pulse).toEqual({ name: 'hit', duration: 420, iterations: 1, presses: 'none' });
});

test('with reduced motion: a still edge, and a mark that does not move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, SLOWER);
  await tile(page, '4s').click();
  await expect(marked(page)).toHaveCount(1);
  await expect(flash(page)).toHaveCSS('opacity', '1');
  await expect(flash(page)).toHaveCSS('animation-name', 'none');
  await expect(marked(page).locator('.tile__body')).toHaveCSS('transform', 'none');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(flash(page)).toHaveCount(0);
  await expect(marked(page)).toHaveCount(0, { timeout: 4000 });
});

test.describe('speed', () => {
  // Timed by the clock, which other test runs on this machine can hold up: a slow go gets another.
  test.describe.configure({ retries: 2 });

  test('a discard is painted at once with a slow processor', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, SLOWER);
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    // How long until a frame has the discard in it, and until one has the feedback; and which frames.
    const { painted, told } = await tile(page, '4s').evaluate(
      (button: HTMLElement) =>
        new Promise<Record<'painted' | 'told', { frame: number; ms: number }>>((done) => {
          const start = performance.now();
          const now = () => ({ frame, ms: performance.now() - start });
          let frame = 0;
          let painted: ReturnType<typeof now> | undefined;
          button.click();
          const look = () => {
            frame++;
            if (document.querySelector('.river .tile')) painted ??= now();
            if (painted && document.querySelector('.hit')) done({ painted, told: now() });
            else requestAnimationFrame(look);
          };
          requestAnimationFrame(look);
        }),
    );
    console.log(`4x CPU: discard painted after ${painted.ms.toFixed(0)}ms, told after ${told.ms.toFixed(0)}ms`);
    // The very next frame, and not held up by working out the feedback: true at any speed.
    expect(painted.frame).toBe(1);
    expect(told.frame).toBeGreaterThan(1);
    // GitHub's runner is several times slower, and varies.
    const slack = process.env.CI ? 4 : 1;
    expect(painted.ms).toBeLessThan(150 * slack);
    expect(told.ms).toBeLessThan(400 * slack);
  });
});
