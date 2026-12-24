/** After the hand: its efficiency on the result, and the discard-by-discard review. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);

async function open(page: Page, fixed: FixedDeal, level: LevelId = 'baby') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const title = (page: Page) => page.locator('.result__title');
const button = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true });
const summary = (page: Page) => page.getByRole('region', { name: 'Your discards' });
const review = (page: Page) => page.getByRole('dialog', { name: 'Your discards' });
const rows = (page: Page) => review(page).locator('.row__button');
const atRest = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
const fits = async (page: Page) =>
  expect(
    await page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll('.review')].every(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ),
  ).toBe(true);

/** Discards the tile of this kind: a held one, or the drawn one if it is the only one. */
const discard = (page: Page, notation: string) =>
  hand(page)
    .getByRole('button', { name: new RegExp(`^${name(notation).replace(/[()]/g, '\\$&')}`) })
    .first()
    .click();

async function tsumogiri(page: Page, times: number) {
  for (let turn = 0; turn < times; turn++) await drawn(page).click();
}

const openReview = (page: Page) => button(page, 'Review your discards').click();

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

// 345p 666s 78s 99p waits on 6s, 9s and 9p: 1 + 4 + 2 tiles unseen.
const READY: FixedDeal = { hand: '345p666s78s99p', draws: '1m2m6s' };

test('a hand of best discards, with a Riichi that could have been declared', async ({ page }) => {
  await open(page, READY);
  await page.getByText('Names on hover').click();
  await tsumogiri(page, 2);
  await button(page, 'Win').click();
  await expect(summary(page)).toContainText('100% hand efficiency');
  await expect(summary(page)).toContainText('Both of your discards were the most efficient.');
  await expect(button(page, 'Play again')).toHaveClass(/button--primary/);
  await openReview(page);
  await expect(review(page)).toContainText(
    'How many useful tiles your discards kept open. It ignores the value of your hand.',
  );
  await expect(review(page)).toContainText(
    'You were ready on turn 1 and could have declared Riichi, which adds at least 1 han to most winning hands.',
  );
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toHaveAccessibleName(`Turn 1, ${name('1m')}, 7 useful tiles, best`);
  await expect(rows(page).first()).toHaveText(/Turn 1\s*7 useful tiles\s*Best/);
  // A closed row holds pictures only.
  await expect(rows(page).first().getByRole('img', { includeHidden: false })).toHaveCount(0);
  await expect(rows(page).first().locator('[tabindex]')).toHaveCount(0);

  await rows(page).first().click();
  await expect(rows(page).first()).toHaveAttribute('aria-expanded', 'true');
  const held = review(page).getByRole('group', { name: 'Your hand then' });
  await expect(held.getByRole('img')).toHaveCount(11);
  await expect(held.getByRole('img').last()).toHaveAccessibleName(`${name('1m')}, just drawn`);
  const yours = review(page).getByRole('region', { name: 'Yours' });
  await expect(yours).toContainText('Ready · 7 useful tiles');
  const useful = yours.getByRole('group', { name: /Useful tiles/ });
  await expect(useful.getByRole('img')).toHaveCount(3);
  await expect(useful).toHaveText('×2 unseen×1 unseen×4 unseen');
  await expect(review(page).getByRole('region', { name: 'Best' })).toHaveCount(0);
  // Names follow the switch here as anywhere.
  await useful.getByRole('img').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(review(page).locator('.tile__name')).toHaveText(name('6s'));
  await fits(page);
  await rows(page).first().click();
  await expect(rows(page).first()).toHaveAttribute('aria-expanded', 'false');
  await expect(held).toHaveCount(0);
});

test('slower and step-back discards', async ({ page }) => {
  // 4567s waits on 4s and 7s, six tiles; breaking it leaves only 9p.
  await open(page, { hand: '123m456p4567s', draws: '9p9p1m7s' });
  await tsumogiri(page, 1);
  await discard(page, '4s');
  await discard(page, '5s');
  // Turn 4: back to a wait, and a win on the 9p is not there.
  await drawn(page).click();
  await expect(button(page, 'Win')).toBeVisible();
  for (let turn = 5; turn <= 17; turn++) await drawn(page).click();
  await openReview(page);
  await expect(rows(page).nth(1)).toHaveAccessibleName(
    `Turn 2, ${name('4s')}, 2 useful tiles, best is ${name('9p')} with 6`,
  );
  await expect(rows(page).nth(2)).toHaveAccessibleName(
    new RegExp(`^Turn 3, ${name('5s').replace(/[()]/g, '\\$&')}, step back, best is `),
  );
  await expect(rows(page).nth(2)).toContainText('Step back');
  await rows(page).nth(1).click();
  await expect(review(page).getByRole('region', { name: 'Yours' })).toContainText(
    'Ready · 2 useful tiles',
  );
  await expect(review(page).getByRole('region', { name: 'Best' })).toContainText(
    'Ready · 6 useful tiles',
  );
  await rows(page).nth(2).click();
  await expect(review(page).getByRole('region', { name: 'Yours' }).nth(1)).toContainText(
    '1 from ready',
  );
  await fits(page);
});

test('missed wins and a dead end', async ({ page }) => {
  // Ready on 3s only. All four come and are thrown away, then the 7m is kept out.
  await open(page, { hand: '123m456p99s24s', draws: '3s3s3s3s7m1z'.replace('1z', '8m') });
  await tsumogiri(page, 5);
  for (let turn = 6; turn <= 17; turn++) await drawn(page).click();
  await expect(summary(page)).toContainText('You missed a win on turns 1, 2, 3 and 4.');
  await openReview(page);
  await expect(rows(page).first()).toHaveAccessibleName(`Turn 1, ${name('3s')}, missed win`);
  await expect(rows(page).nth(4)).toHaveAccessibleName(
    new RegExp('^Turn 5, .*, no useful tiles left, best is '),
  );
  await rows(page).first().click();
  const whole = review(page).getByRole('group', { name: 'Your complete hand' });
  await expect(whole.getByRole('img')).toHaveCount(11);
  await expect(whole).toContainText('Sequence');
  await expect(whole).toContainText('Pair');
  await expect(review(page)).not.toContainText('Riichi, which');
  await fits(page);
});

test('a Kan that passed a win by', async ({ page }) => {
  await open(
    page,
    { hand: '1111m23m456p789s9p', draws: '9p4m', replacements: '1s', doraIndicators: '5z' },
    'family',
  );
  await button(page, 'Kan').click();
  // The replacement, then the winning 4m.
  await drawn(page).click();
  await button(page, 'Win').click();
  await expect(summary(page)).toContainText('You missed a win on turn 1.');
  await expect(summary(page)).toContainText('Your other discard was the most efficient.');
  await openReview(page);
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toHaveAccessibleName(`Turn 1, Kan of ${name('1m')}, missed win`);
  await expect(rows(page).first()).toHaveText(/Turn 1\s*Kan of\s*Missed win/);
  await rows(page).first().click();
  await expect(
    review(page).getByRole('group', { name: 'Your complete hand' }).getByRole('img'),
  ).toHaveCount(14);
  await fits(page);
});

test('after Riichi nothing more is scored', async ({ page }) => {
  await open(page, { hand: '345p666s78s99p', draws: '1m2m3m' });
  await button(page, 'Riichi').click();
  await tsumogiri(page, 17);
  await expect(title(page)).toHaveText('The draws ran out');
  await expect(summary(page)).toContainText('Your discard was the most efficient.');
  await openReview(page);
  await expect(rows(page)).toHaveCount(17);
  await expect(rows(page).first()).toHaveAccessibleName(
    `Turn 1, ${name('1m')} for Riichi, 7 useful tiles, best`,
  );
  await expect(rows(page).nth(1)).toHaveAccessibleName(`Turn 2, ${name('2m')}, after Riichi`);
  await expect(review(page)).not.toContainText('could have declared');
});

test('the last discard is not scored', async ({ page }) => {
  await open(page, { hand: '147m258p369s1p' });
  await tsumogiri(page, 17);
  await openReview(page);
  await expect(rows(page).last()).toContainText('Last discard');
  await expect(rows(page).last()).toHaveAccessibleName(/^Turn 17, .*, last discard$/);
});

test('a win before any discard leaves nothing to review', async ({ page }) => {
  await open(page, { hand: '345p666s789s9p', draws: '9p' });
  await button(page, 'Win').click();
  await expect(summary(page)).toHaveText(
    'You won before discarding, so there was nothing to review.',
  );
  await expect(button(page, 'Review your discards')).toHaveCount(0);
});

test('nothing of the review is there during play', async ({ page }) => {
  // Every draw thrown straight back is a best discard, so nothing is told.
  await open(page, { hand: '345p666s78s99p', draws: '1m2m3m4m' });
  await tsumogiri(page, 3);
  // Everything in the page, shown or only read out.
  const said = await page.evaluate(() =>
    [
      document.body.textContent,
      ...[...document.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label')),
    ].join(' '),
  );
  expect(said).not.toMatch(/efficien|useful|missed|from ready|\bbest\b|complete hand/i);
  await expect(page.locator('.review, .review-summary')).toHaveCount(0);
});

const WINS: [LevelId, FixedDeal][] = [
  ['baby', READY],
  ['junior', { hand: '123m456p789s45s99p', draws: '1m2m6s' }],
  ['family', { hand: '123m456p789s45s99p', draws: '1m2m6s' }],
  ['riichi', { hand: '123m456p789s45s99p', draws: '1z2z6s' }],
  ['riichi-fu', { hand: '123m456p789s45s99p', draws: '1z2z6s' }],
];

for (const [level, fixed] of WINS) {
  test(`${level}: reviewed after a win and after a draw`, async ({ page }) => {
    await open(page, fixed, level);
    await tsumogiri(page, 2);
    await button(page, 'Win').click();
    await expect(summary(page)).toContainText('100% hand efficiency');
    await openReview(page);
    await expect(rows(page)).toHaveCount(2);
    await rows(page).first().click();
    await expect(review(page).getByRole('region', { name: 'Yours' })).toContainText('Ready');
    await button(page, 'Back to result').click();

    // Another hand, run out. The last deal is dealt again.
    await button(page, 'Play again').click();
    await tsumogiri(page, 2);
    await expect(drawn(page)).toBeVisible();
    // The winning tile is kept rather than declared, then the rest thrown away.
    while (await drawn(page).isVisible()) await drawn(page).click();
    await expect(title(page)).toHaveText('The draws ran out');
    // The fixed third draw wins; the wall may bring more.
    await expect(summary(page)).toContainText(/You missed a win on turns? 3\b/);
    await openReview(page);
    expect(await rows(page).count()).toBeGreaterThanOrEqual(17);
    await fits(page);
  });
}

test('Back returns to the result as it was left, and no further', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await open(page, READY);
  await tsumogiri(page, 2);
  await button(page, 'Win').click();
  const address = page.url();
  await atRest(page);
  await button(page, 'Review your discards').scrollIntoViewIfNeeded();
  const scroll = () => page.evaluate(() => window.scrollY);
  const at = await scroll();
  expect(at).toBeGreaterThan(0);

  const returned = async () => {
    await expect(review(page)).toHaveCount(0);
    // Nothing plays again. Read at once, before anything could finish.
    const moving = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => (a.effect as KeyframeEffect).target?.closest('.result')).length,
    );
    expect(moving).toBe(0);
    await expect(button(page, 'Review your discards')).toBeFocused();
    expect(await scroll()).toBe(at);
    await expect(page.locator('.call')).toHaveCSS('opacity', '0');
    expect(page.url()).toBe(address);
  };

  await openReview(page);
  await rows(page).first().click();
  await page.goBack();
  await returned();

  await openReview(page);
  await button(page, 'Back to result').click();
  await returned();

  await openReview(page);
  await page.keyboard.press('Escape');
  await returned();

  // One more Back leaves the hand, as it did before there was a review.
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toHaveCount(0);
});

test('a double press does not go back past the result', async ({ page }) => {
  await open(page, READY);
  await tsumogiri(page, 2);
  await button(page, 'Win').click();
  await openReview(page);
  await button(page, 'Back to result').dblclick();
  await expect(review(page)).toHaveCount(0);
  await expect(title(page)).toBeVisible();
});

test('the whole review by keyboard', async ({ page }) => {
  await open(page, READY);
  await drawn(page).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await button(page, 'Win').focus();
  await page.keyboard.press('Enter');
  await button(page, 'Review your discards').focus();
  await page.keyboard.press('Enter');
  await expect(review(page).getByRole('heading', { name: 'Your discards' })).toBeFocused();
  // Past the Guide to the first row.
  await page.keyboard.press('Tab');
  await expect(button(page, 'Guide').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(rows(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(rows(page).first()).toHaveAttribute('aria-expanded', 'true');
  // The hand, your tile, then the useful tiles: one stop each.
  await page.keyboard.press('Tab');
  await expect(
    review(page).getByRole('group', { name: 'Your hand then' }).getByRole('img').first(),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(
    review(page).getByRole('group', { name: /Useful tiles/ }).getByRole('img').first(),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(rows(page).nth(1)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(rows(page).nth(1)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Review your discards')).toBeFocused();
});

test('the guide explains the terms', async ({ page }) => {
  await page.goto('./?level=baby&seed=1');
  await button(page, 'Guide').click();
  const guide = page.getByRole('dialog', { name: 'Baby guide' });
  for (const term of ['useful tiles', 'Ready means', 'step back', 'ukeire', 'tenpai', 'shanten']) {
    await expect(guide).toContainText(term);
  }
});

test('the guide opens over the review and closes back to it', async ({ page }) => {
  await open(page, READY);
  await tsumogiri(page, 2);
  await button(page, 'Win').click();
  await openReview(page);
  await review(page).getByRole('button', { name: 'Guide' }).click();
  const guide = page.getByRole('dialog', { name: 'Baby guide' });
  await expect(guide).toContainText('ukeire');
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  await expect(review(page)).toBeVisible();
});

test('rows move softly, and not at all with reduced motion', async ({ page }) => {
  await open(page, READY);
  await tsumogiri(page, 2);
  await button(page, 'Win').click();
  await openReview(page);
  await atRest(page);
  const moving = () => page.evaluate(() => document.getAnimations().length);
  await rows(page).first().click();
  expect(await moving()).toBeGreaterThan(0);
  await atRest(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await rows(page).first().click();
  expect(await moving()).toBe(0);
  await rows(page).first().click();
  expect(await moving()).toBe(0);
});
