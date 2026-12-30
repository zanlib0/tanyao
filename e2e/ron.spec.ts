/** Winning from an opponent's discard, in Riichi and Family. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);

async function open(page: Page, fixed: FixedDeal) {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ seat: 'south', doraIndicators: '9m', uraIndicators: '9m', ...fixed } as const],
  });
  await page.goto('./?level=riichi&seed=1');
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const win = (page: Page) => page.getByRole('button', { name: 'Win', exact: true });
const riichi = (page: Page) => page.getByRole('button', { name: 'Riichi', exact: true });
const message = (page: Page) => page.getByRole('status');
const title = (page: Page) => page.locator('.result__title');
const reveal = (page: Page) => page.getByRole('group', { name: 'Winning hand' });

const fits = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

// Waits on 1p and 4p, with Pinfu, and Tanyao on 4p.
const PINFU = '234m567m23p678s55s';
const RON: FixedDeal = { hand: PINFU, draws: '5z6z', opponents: '1z4p2z' };

test('the result names the seat, marks the tile and works out the fu', async ({ page }) => {
  await open(page, RON);
  await drawn(page).click();
  await win(page).click();
  await expect(title(page)).toHaveText('Ron from North');
  await expect(title(page)).toBeFocused();
  await expect(reveal(page).getByRole('img')).toHaveCount(14);
  await expect(reveal(page).getByRole('img', { name: 'winning tile' })).toHaveAccessibleName(
    `${name('4p')}, winning tile`,
  );
  // The tile drawn beside it is not in the hand.
  await expect(reveal(page).getByRole('img', { name: name('6z') })).toHaveCount(0);
  await fits(page);

  await page.getByRole('button', { name: 'Show fu', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Fu' }).getByRole('row', { name: 'Pinfu by Ron 30 fu' })).toBeVisible();
  const working = page.getByRole('region', { name: 'Fu and points' });
  await expect(working).toContainText('Discarder pays 4 shares: 1,920, rounded up to 2,000');
  await expect(working.locator('.points-paid > p')).toHaveText(['A share of 480', 'By Ron: 4 shares, 2,000, from North']);
  await fits(page);
});

test('by touch and by keyboard', async ({ page, hasTouch }) => {
  await open(page, RON);
  if (hasTouch) {
    await drawn(page).tap();
    await win(page).tap();
  } else {
    await drawn(page).focus();
    await page.keyboard.press('Enter');
    await win(page).focus();
    await page.keyboard.press('Enter');
  }
  await expect(title(page)).toHaveText('Ron from North');
});

test('with reduced motion the winning hand is simply there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, RON);
  await drawn(page).click();
  await win(page).click();
  await expect(title(page)).toHaveText('Ron from North');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('nothing on the page tells a discard that wins from one that does not', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // The same hand and draws; only the North discard differs, and its name is taken out.
  const look = async (tile: string) => {
    await open(page, { ...RON, opponents: `1z${tile}2z` });
    await drawn(page).focus();
    return page.evaluate(async (called) => {
      const settled = async () => {
        while (document.getAnimations().length > 0) {
          await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null)));
          await new Promise(requestAnimationFrame);
        }
      };
      // A tile in flight is marked by how far it has to go, so a press during the deal would
      // make the page depend on when it came.
      await settled();
      const seen: string[] = [];
      const note = () => {
        const body = document.querySelector('main')!.cloneNode(true) as HTMLElement;
        // The wall behind differs, and pictures are named by their file.
        body.querySelectorAll('.wall, img').forEach((element) => element.remove());
        body.querySelectorAll('[data-piece]').forEach((element) => element.removeAttribute('data-piece'));
        seen.push(
          body.outerHTML.replaceAll(called, 'TILE'),
          document.activeElement!.className,
          getComputedStyle(document.querySelector('.button--win')!).cssText,
          `${document.getAnimations().length}`,
        );
      };
      (document.activeElement as HTMLElement).click();
      await new Promise(requestAnimationFrame);
      note();
      // Long enough for the feedback on the discard, which is the best either way, to have come.
      await settled();
      await new Promise((done) => setTimeout(done, 300));
      note();
      return seen;
    }, name(tile));
  };
  expect(await look('4p')).toEqual(await look('9s'));
});

test('without a yaku it is refused, and nothing changes', async ({ page }) => {
  await open(page, { hand: '111m234p567p78s99p', draws: '5z6z', opponents: '6s1z2z' });
  await drawn(page).click();
  await win(page).click();
  await expect(message(page)).toHaveText('A Ron needs a yaku.');
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  await expect(drawn(page)).toHaveAccessibleName(`${name('6z')}, just drawn`);
  await fits(page);
});

test('in furiten it is refused with the reason, but a self-draw wins', async ({ page }) => {
  await open(page, { hand: PINFU, draws: '1p6z4p', opponents: '4p1z2z' });
  await drawn(page).click();
  await win(page).click();
  await expect(message(page)).toHaveText(`Furiten: you discarded ${name('1p')}.`);
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  await fits(page);
  await drawn(page).click();
  await win(page).click();
  await expect(title(page)).toHaveText('Complete');
});

test('after Riichi, one passed up rules out the next', async ({ page }) => {
  await open(page, { hand: PINFU, draws: '5z6z7z', opponents: '1z1p2z4p3z3z' });
  await riichi(page).click();
  await drawn(page).click();
  await drawn(page).click();
  await win(page).click();
  await expect(message(page)).toHaveText(`Furiten: you passed up ${name('1p')}.`);
});

const hit = (page: Page) => page.locator('.hit');

/** Told at once, as a missed self-draw is. */
async function toldMissed(page: Page) {
  await expect(win(page)).toHaveClass(/button--missed/);
  await expect(hit(page)).toHaveCount(1);
  await expect(message(page)).toHaveText('Missed win');
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`one passed up is told at once, then found in the review (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    // The self-draw that ends the hand comes two turns later.
    await open(page, { hand: PINFU, draws: '5z6z7z1p', opponents: '1z4p2z3z3z3z4z4z4z' });
    await drawn(page).click();
    // Long enough for a verdict on the discard before, had it been a mistake.
    await page.waitForTimeout(300);
    await expect(message(page)).toHaveText('');
    await expect(hit(page)).toHaveCount(0);
    await drawn(page).click();
    await toldMissed(page);
    await expect(page.locator('.tile--best')).toHaveCount(0);
    await expect(win(page)).not.toHaveClass(/button--missed/, { timeout: 4000 });

    await drawn(page).click();
    await win(page).click();
    const summary = page.getByRole('region', { name: 'Your discards' });
    await expect(summary).toContainText('Missed win, turn 2');
    await expect(summary).toContainText('2 of 2 best');
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    const review = page.getByRole('dialog', { name: 'Discards' });
    const row = review.getByRole('button', { name: `Turn 2, ${name('6z')}, missed win` });
    await row.click();
    await expect(review.getByText('Ron from North', { exact: true })).toBeVisible();
    const whole = review.getByRole('group', { name: 'Your complete hand' });
    await expect(whole.getByRole('img')).toHaveCount(14);
    await expect(whole.getByRole('group', { name: 'Sequence' })).toHaveCount(4);
    await expect(whole.getByRole('img', { name: 'winning tile' })).toHaveAccessibleName(
      `${name('4p')}, winning tile`,
    );
    await fits(page);
  });
}

test('one passed up by a Kan is told too', async ({ page }) => {
  await open(page, {
    hand: '1111m23m23p555z99s',
    draws: '6z7z',
    opponents: '4p1z1z',
    replacements: '2m',
  });
  await drawn(page).click();
  await page.getByRole('button', { name: 'Kan', exact: true }).click();
  await toldMissed(page);
});

test('one passed up by the last discard is told on the result', async ({ page }) => {
  await open(page, {
    hand: PINFU,
    draws: '6666z7777z9999s7777p88p',
    opponents: '1111m8888m9999p1111s2222s3333s4444s1111z2222z3333z4444z5555z4p',
  });
  for (let turn = 1; turn <= 17; turn++) await drawn(page).click();
  await page.waitForTimeout(300);
  await expect(hit(page)).toHaveCount(0);
  await drawn(page).click();
  await expect(title(page)).toHaveText('Out of draws');
  await expect(hit(page)).toHaveCount(1);
  await expect(page.locator('.feedback-said')).toHaveText('Missed win');
  await expect(page.getByRole('region', { name: 'Your discards' })).toContainText('Missed win, turn 18');
});

test('without a yaku, or in furiten, none was missed', async ({ page }) => {
  const nothingMissed = async () => {
    await page.waitForTimeout(300);
    await expect(hit(page)).toHaveCount(0);
    await expect(win(page)).not.toHaveClass(/button--missed/);
    await expect(message(page)).toHaveText('');
  };
  await open(page, { hand: '111m234p567p78s99p', draws: '5z6z7z', opponents: '6s1z2z' });
  await drawn(page).click();
  await drawn(page).click();
  await nothingMissed();

  // The 1p goes before the hand waits on it.
  await open(page, { hand: '234m567m123p678s5s', draws: '6z5s7z1z', opponents: '2z2z3z4p1z2z' });
  await hand(page).getByRole('button', { name: name('1p') }).click();
  await drawn(page).waitFor();
  await hand(page).getByRole('button', { name: name('6z') }).click();
  await win(page).click();
  await expect(message(page)).toHaveText(`Furiten: you discarded ${name('1p')}.`);
  // The flash for breaking up the 123p goes first.
  await expect(hit(page)).toHaveCount(0);
  await drawn(page).click();
  await nothingMissed();
});

test('Riichi, then Ippatsu by Ron', async ({ page }) => {
  // A whole hand with animations on, as it is played.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, { hand: '111m234p567p78s99p', draws: '5z6z', opponents: '6s1z2z' });
  await riichi(page).click();
  await drawn(page).click();
  await win(page).click();
  await expect(title(page)).toHaveText('Ron from West');
  const yaku = page.getByRole('table', { name: 'Yaku' });
  await expect(yaku.getByRole('row', { name: 'Ippatsu 1 han' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Uradora indicators' })).toBeVisible();
  // For a self-draw that no discard could have won. This one was.
  await expect(page.getByText(/^No Ron on this hand/)).toHaveCount(0);
});

test('the guide explains Ron and furiten, where there are opponents', async ({ page }) => {
  await page.goto('./?level=riichi&seed=1');
  await page.getByRole('button', { name: 'Guide' }).click();
  const guide = page.getByRole('dialog', { name: 'Riichi guide' });
  await expect(guide.getByRole('heading', { name: 'Ron', exact: true }).first()).toBeVisible();
  await expect(guide.getByText('needs a yaku')).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Furiten' })).toBeVisible();
  await expect(
    guide.getByText(
      'Ron: the discarding player pays four shares. When East wins by ron, the discarding player pays six shares instead.',
    ),
  ).toBeVisible();
  await fits(page);

  await page.goto('./?level=junior&seed=1');
  await page.getByRole('button', { name: 'Guide' }).click();
  await expect(page.getByRole('heading', { name: 'Yaku', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Furiten' })).toHaveCount(0);
});

test.describe('Family', () => {
  /** Waits on 1p and 4p; only the 4p makes it Tanyao. */
  const OPEN = '234m567m23p678s55s';

  async function family(page: Page, fixed: FixedDeal) {
    await page.addInitScript((hook) => (window.tanyaoTest = hook), {
      deals: [{ doraIndicators: '5z', uraIndicators: '5z', ...fixed }],
    });
    await page.goto('./?level=family&seed=1');
  }

  test('a Ron is taken by keyboard, and the discarder pays three shares', async ({ page }) => {
    await family(page, { hand: OPEN, draws: '5z6z', opponents: '9m4p' });
    // Double Riichi, Ippatsu and Tanyao: 4 han, 2000 a share.
    await riichi(page).press('Enter');
    await drawn(page).press('Enter');
    await win(page).press('Enter');
    await expect(title(page)).toHaveText('Ron from across');
    await expect(page.getByRole('table', { name: 'Yaku' }).getByRole('row', { name: 'Total 4 han' })).toBeVisible();
    await expect(page.locator('.points-paid > p')).toHaveText(['A share of 2,000', 'By Ron: 3 shares, 6,000, from the discarder']);
    await expect(page.locator('.result')).not.toContainText(/East|South|West|North/);
  });

  test('1 han by Ron: a share, and three of them from the discarder', async ({ page }) => {
    await family(page, { hand: OPEN, draws: '5z', opponents: '4p' });
    await drawn(page).click();
    await win(page).click();
    await expect(page.locator('.points-paid > p')).toHaveText([
      'A share of 300',
      'By Ron: 3 shares, 900, from the discarder',
    ]);
  });

  test('a self-draw is still paid by each', async ({ page }) => {
    await family(page, { hand: OPEN, draws: '5z4p', opponents: '9m9m9m' });
    await drawn(page).click();
    await win(page).click();
    await expect(page.locator('.points-paid > p')).toHaveText([
      'A share of 500',
      'By Tsumo: 500 from each',
    ]);
  });

  test('without a yaku, then in furiten, a Ron is refused and nothing changes', async ({ page }) => {
    await family(page, { hand: '111m234p567p78s99p', draws: '5z6z', opponents: '6s' });
    await drawn(page).click();
    await win(page).click();
    await expect(message(page)).toHaveText('A Ron needs a yaku.');
    await expect(drawn(page)).toHaveAccessibleName(`${name('6z')}, just drawn`);

    await family(page, { hand: OPEN, draws: '1p6z', opponents: '4p' });
    await drawn(page).click();
    await win(page).click();
    await expect(message(page)).toHaveText(`Furiten: you discarded ${name('1p')}.`);
    await expect(title(page)).toHaveCount(0);
  });

  test('a Ron passed up is a missed win, named by position in the review', async ({ page }) => {
    await family(page, { hand: OPEN, draws: '5z6z', opponents: '4p' });
    await drawn(page).click();
    await expect(win(page)).not.toHaveClass(/button--missed/);
    await drawn(page).click();
    await expect(win(page)).toHaveClass(/button--missed/);
    while (await drawn(page).isVisible()) await drawn(page).click();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    const review = page.getByRole('dialog', { name: 'Discards' });
    await review.getByRole('button', { name: /^Turn 2, .*, missed win$/ }).click();
    await expect(review.getByText('Ron from the right', { exact: true })).toBeVisible();
  });

  test('the guide explains Ron, furiten and the payment, without winds', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('./?level=family&seed=1');
    await page.getByRole('button', { name: 'Guide' }).click();
    const guide = page.getByRole('dialog', { name: 'Family guide' });
    await expect(guide.getByRole('heading', { name: 'Ron', exact: true })).toBeVisible();
    await expect(guide.getByText('needs a yaku')).toBeVisible();
    await expect(guide.getByText('the discarder pays all three shares')).toBeVisible();
    await expect(guide.getByRole('heading', { name: 'Furiten' })).toBeVisible();
    await expect(guide).not.toContainText(/\b(East|South|West|North|winds?|seat)\b/i);
    await fits(page);
  });
});
