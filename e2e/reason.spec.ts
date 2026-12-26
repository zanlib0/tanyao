/** Why a discard was weaker: beside the mark on the best tile, and again in the review. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);

async function open(page: Page, fixed: FixedDeal, level: LevelId = 'baby') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const button = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true });
const marked = (page: Page) => hand(page).locator('.tile--best');
const reason = (page: Page) => page.locator('.reason');
const said = (page: Page) => page.locator('.feedback-said');
const rows = (page: Page) => page.getByRole('dialog', { name: 'Discards' }).locator('.row__button');
const discard = (page: Page, notation: string) =>
  hand(page)
    .getByRole('button', { name: new RegExp(`^${name(notation).replace(/[()]/g, '\\$&')}`) })
    .first()
    .click();

// A 7m to throw away, beside two melds, a pair and a two-sided shape.
const HAND: FixedDeal = { hand: '123m456p23s99p', draws: '7m8p' };

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the reason comes and goes with the mark, and the review gives it again', async ({ page }) => {
  await open(page, HAND);
  await expect(drawn(page)).toBeVisible();
  await expect(reason(page)).toHaveCount(0);
  await discard(page, '2m');
  await expect(marked(page)).toHaveCount(1);
  await expect(reason(page)).toHaveText('Split a finished meld');
  // Heard once, with the best tile.
  await expect(said(page)).toHaveText(`Best was ${name('7m')}. Split a finished meld`);
  await expect(reason(page)).toHaveAttribute('aria-hidden', 'true');
  await expect(marked(page)).toHaveCount(0, { timeout: 4000 });
  await expect(reason(page)).toHaveCount(0);
  await expect(said(page)).toHaveText('');

  while (await drawn(page).isVisible()) await drawn(page).click();
  await button(page, 'Review').click();
  await expect(rows(page).first()).toContainText('Split a finished meld');
  await expect(rows(page).first()).toHaveAccessibleName(
    `Turn 1, ${name('2m')}, step back, best is ${name('7m')}, split a finished meld`,
  );
});

test('no reason where none is clear: the best tile shows as ever', async ({ page }) => {
  await open(page, { hand: '123m456p4567s', draws: '9p1m' });
  await discard(page, '4s');
  await expect(marked(page)).toHaveCount(1);
  await expect(reason(page)).toHaveCount(0);
  await expect(said(page)).toHaveText(`Best was ${name('9p')}`);
});

test('the next move is taken at once and takes the reason away', async ({ page }) => {
  await open(page, HAND);
  await discard(page, '2s');
  await expect(reason(page)).toHaveText('Broke a two-sided shape');
  await button(page, 'Riichi').click();
  // What the player is doing now comes first.
  await expect(page.getByRole('status')).not.toContainText('Broke');
  await button(page, 'Cancel Riichi').click();
  await discard(page, '7m');
  await expect(reason(page)).toHaveCount(0, { timeout: 1000 });
});

for (const size of [
  { width: 360, height: 640 },
  { width: 1280, height: 800 },
  { width: 740, height: 360 },
]) {
  test(`${size.width}x${size.height}: the reason moves nothing and clears the tags`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // The lone winds stand in the middle of the hand, under the message.
    await open(page, { hand: '123m456p12z23s789s', draws: '9p3p' }, 'riichi');
    const top = () => hand(page).evaluate((element) => element.getBoundingClientRect().top);
    const before = await top();
    await discard(page, '2m');
    await expect(reason(page)).toHaveText('Split a finished meld');
    expect(await top()).toBe(before);
    const { bottom } = await reason(page).evaluate((element) => element.getBoundingClientRect());
    const tags = await page
      .locator('.tile__mark')
      .evaluateAll((all) => all.map((tag) => tag.getBoundingClientRect().top));
    expect(Math.min(...tags)).toBeGreaterThanOrEqual(bottom - 2);
  });
}
