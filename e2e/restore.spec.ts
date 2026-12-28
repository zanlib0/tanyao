/** A hand survives a refresh: the moves are in the address, the order in the history entry. */
import { expect, test, type Page } from '@playwright/test';
import type { FixedDeal, LevelId } from '../src/rules';

const button = (page: Page, text: string) => page.getByRole('button', { name: text, exact: true });
const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const tiles = (page: Page) => hand(page).getByRole('button');
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const message = (page: Page) => page.getByRole('status');
const title = (page: Page) => page.locator('.result__title');
const review = (page: Page) => page.getByRole('dialog', { name: 'Discards' });
const picker = (page: Page) => page.getByRole('heading', { name: 'Tanyao', level: 1 });
const moves = (page: Page) => new URL(page.url()).searchParams.get('moves');

/** Every tile on the table, by the group it is in, and the draws left. */
const position = (page: Page) =>
  page.locator('main').evaluate((main) =>
    [...main.querySelectorAll('[aria-label], .wall__count')]
      .filter((element) => !element.closest('dialog'))
      .map((element) => element.getAttribute('aria-label') ?? element.textContent),
  );

/** The result and everything it says. */
const result = async (page: Page) => ({
  text: await page.locator('.result__title, .points-paid, .yaku, .note, .review-summary').allTextContents(),
  tiles: await position(page),
});

async function reloadsTheSame(page: Page) {
  const before = await position(page);
  await page.reload();
  await expect(tiles(page).first()).toBeVisible();
  expect(await position(page)).toEqual(before);
}

async function open(page: Page, fixed: FixedDeal, level: LevelId = 'riichi') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const level of ['baby', 'junior', 'family', 'riichi'] as const) {
  test(`${level}: a reload, or the link opened elsewhere, shows the same position`, async ({
    page,
    browser,
  }) => {
    await page.goto(`./?level=${level}&seed=123`);
    expect(moves(page)).toBeNull();
    await reloadsTheSame(page);
    // From the hand and the drawn tile alike.
    await tiles(page).nth(2).click();
    await drawn(page).click();
    await tiles(page).nth(0).click();
    await expect.poll(() => moves(page)).toHaveLength(3);
    await reloadsTheSame(page);
    await drawn(page).click();
    await reloadsTheSame(page);
    expect(moves(page)).toHaveLength(4);

    const other = await browser.newContext();
    const elsewhere = await other.newPage();
    await elsewhere.goto(page.url());
    await expect(tiles(elsewhere).first()).toBeVisible();
    expect(await position(elsewhere)).toEqual(await position(page));
    await other.close();
  });
}

// A Kan, then Riichi, a winning tile passed up, and a win on the next.
const LONG: FixedDeal = {
  hand: '999p111m234s567s1z',
  draws: '9p5z1z6z1z',
  opponents: '2m2m2m3m3m3m4m4m4m5m5m5m',
  replacements: '7z',
};

test('a Kan, Riichi, a missed win, the result and the review all survive', async ({ page }) => {
  await open(page, LONG);
  await button(page, 'Kan').click();
  await reloadsTheSame(page);
  await expect(page.getByRole('group', { name: 'Closed Kan' })).toBeVisible();
  await drawn(page).click();

  // Pressed, and not yet discarded.
  await button(page, 'Riichi').click();
  await reloadsTheSame(page);
  await expect(message(page)).toHaveText('Choose a discard');
  await expect(button(page, 'Cancel Riichi')).toBeVisible();
  await drawn(page).click();
  await reloadsTheSame(page);
  await expect(message(page)).toHaveText('Hand locked');

  await drawn(page).click();
  await reloadsTheSame(page);
  await drawn(page).click();
  await button(page, 'Win').click();
  await expect(title(page)).toHaveText('Complete');
  const won = await result(page);
  expect(won.text.join()).toContain('Missed win, turn 3');

  await page.reload();
  await expect(title(page)).toHaveText('Complete');
  expect(await result(page)).toEqual(won);

  await button(page, 'Review').click();
  await expect(review(page)).toBeVisible();
  const reviewed = await review(page).innerText();
  await page.reload();
  await expect(review(page)).toBeVisible();
  expect(await review(page).innerText()).toBe(reviewed);
  await review(page).getByRole('button', { name: 'Back' }).click();
  await expect(review(page)).toBeHidden();
  expect(await result(page)).toEqual(won);
});

test('a hand that ran out of draws is returned to', async ({ page }) => {
  await open(page, { hand: '147m258p369s567z9m' }, 'junior');
  for (let turn = 0; turn < 30; turn++) {
    await expect(page.getByText(turn === 29 ? 'Last draw' : `${29 - turn} left`, { exact: true })).toBeVisible();
    await drawn(page).click();
  }
  await expect(title(page)).toHaveText('Out of draws');
  const over = await result(page);
  await page.reload();
  await expect(title(page)).toHaveText('Out of draws');
  expect(await result(page)).toEqual(over);
});

test('the player’s own order is restored, and a link shows the dealt one', async ({
  page,
  browser,
}) => {
  await page.goto('./?level=riichi&seed=123');
  const names = () => tiles(page).evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')));
  const dealt = await names();
  await tiles(page).nth(0).press('Shift+ArrowRight');
  await tiles(page).nth(1).press('Shift+ArrowRight');
  const arranged = await names();
  expect(arranged).not.toEqual(dealt);
  await page.reload();
  await expect(tiles(page).first()).toBeVisible();
  expect(await names()).toEqual(arranged);

  // Kept through discards, with the drawn tile placed in the hand.
  await drawn(page).press('Shift+ArrowLeft');
  await tiles(page).nth(4).click();
  await reloadsTheSame(page);

  const other = await browser.newContext();
  const elsewhere = await other.newPage();
  await elsewhere.goto('./?level=riichi&seed=123');
  expect(await tiles(elsewhere).evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')))).toEqual(dealt);
  await other.close();
});

test('a held key does not write the history more often than browsers allow', async ({ page }) => {
  await page.addInitScript(() => {
    const replace = window.history.replaceState.bind(window.history);
    const counted = window as unknown as { writes: number };
    counted.writes = 0;
    window.history.replaceState = (...args) => {
      counted.writes++;
      replace(...args);
    };
  });
  await page.goto('./?level=riichi&seed=123');
  for (let press = 0; press < 75; press++) {
    await hand(page).locator('button:focus').or(tiles(page).first()).first().press('Shift+ArrowRight');
    await hand(page).locator('button:focus').press('Shift+ArrowLeft');
  }
  await tiles(page).nth(0).press('Shift+ArrowRight');
  const writes = await page.evaluate(() => (window as unknown as { writes: number }).writes);
  expect(writes).toBeLessThan(100);
  // The last order is written all the same.
  const before = await position(page);
  await page.reload();
  await expect(tiles(page).first()).toBeVisible();
  expect(await position(page)).toEqual(before);
});

/** Discards as fast as they can be, into new hands as each ends, until `count` are made. */
async function play(page: Page, count: number) {
  await page.evaluate(async (wanted) => {
    const frame = () => new Promise((done) => setTimeout(done, 0));
    for (let made = 0; made < wanted; ) {
      const drawn = document.querySelector<HTMLElement>('.hand__drawn button');
      const again = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Play again');
      if (drawn) {
        drawn.click();
        made++;
      } else again!.click();
      await frame();
    }
  }, count);
}

/** Counts history writes, and can refuse them all, as a browser over its limit does. */
async function countWrites(page: Page) {
  await page.addInitScript(() => {
    const counted = window as unknown as { writes: number; refuse: boolean };
    counted.writes = 0;
    for (const method of ['replaceState', 'pushState'] as const) {
      const real = window.history[method].bind(window.history);
      window.history[method] = (...args) => {
        if (counted.refuse) throw new DOMException('Too many calls', 'SecurityError');
        counted.writes++;
        real(...args);
      };
    }
  });
}
const writes = (page: Page) => page.evaluate(() => (window as unknown as { writes: number }).writes);

const RETURNS = {
  'a reload': (page: Page) => page.reload(),
  'Back and Forward': async (page: Page) => {
    await page.goBack();
    await expect(tiles(page)).toHaveCount(0);
    await page.goForward();
  },
  'leaving the app and coming Back': async (page: Page) => {
    await page.goto('about:blank');
    await page.goBack();
  },
  'the arrow and Back': async (page: Page) => {
    await button(page, 'Levels').click();
    await page.goBack();
  },
};

for (const [how, returnBy] of Object.entries(RETURNS)) {
  test(`moves still waiting to be written survive ${how}`, async ({ page }) => {
    await countWrites(page);
    await page.addInitScript(() => {
      // Not on the blank page left for, which has no storage.
      if (location.protocol !== 'about:') localStorage.setItem('tanyao.basics', 'seen');
    });
    await page.goto('./');
    await page.getByRole('button', { name: '2. Junior' }).click();
    await expect(tiles(page).first()).toBeVisible();
    // Into a fourth hand, well past what may be written in the time.
    await play(page, 100);
    expect(await writes(page)).toBeLessThan(100);
    const played = await position(page);
    await returnBy(page);
    await expect(tiles(page).first()).toBeVisible();
    expect(await position(page)).toEqual(played);
  });
}

test('a browser that refuses to write loses nothing, on the table or the review', async ({ page }) => {
  await countWrites(page);
  await page.goto('./?level=junior&seed=123');
  await drawn(page).click();
  await page.evaluate(() => ((window as unknown as { refuse: boolean }).refuse = true));
  await drawn(page).click();
  await drawn(page).click();
  const played = await position(page);
  await page.reload();
  await expect(tiles(page).first()).toBeVisible();
  expect(await position(page)).toEqual(played);

  await page.evaluate(() => ((window as unknown as { refuse: boolean }).refuse = true));
  while (await drawn(page).isVisible()) await drawn(page).click();
  await button(page, 'Review').click();
  await expect(review(page)).toBeVisible();
  await review(page).getByRole('button', { name: 'Back', exact: true }).click();
  await expect(review(page)).toBeHidden();
  await page.reload();
  await expect(title(page)).toHaveText('Out of draws');
});

test('a move is written at once, however much the tiles were rearranged', async ({ page }) => {
  await page.goto('./?level=junior&seed=123');
  for (let press = 0; press < 40; press++) {
    await tiles(page).first().press('Shift+ArrowRight');
    await hand(page).locator('button:focus').press('Shift+ArrowLeft');
  }
  await drawn(page).click();
  expect(moves(page)).toBe('d');
});

for (const seed of ['', '&seed=abc', '&seed=', '&seed=1e21']) {
  test(`moves with "${seed}" for a seed start a hand from the beginning`, async ({ page }) => {
    await page.goto(`./?level=family&moves=ddd${seed}`);
    await expect(tiles(page).first()).toBeVisible();
    await expect(page.getByRole('group', { name: 'Discards', exact: true }).getByRole('img')).toHaveCount(0);
    expect(moves(page)).toBeNull();
    // The seed it was given in its place reads back as the same hand.
    await reloadsTheSame(page);
  });
}

test('Back leaves the table and never undoes a move; Forward resumes the hand', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('./?level=junior&seed=123');
  await drawn(page).click();
  await drawn(page).click();
  const played = await position(page);
  await page.goBack();
  expect(page.url()).toBe('about:blank');
  await page.goForward();
  await expect(tiles(page).first()).toBeVisible();
  expect(await position(page)).toEqual(played);

  // The same within the app, after leaving by the arrow.
  await button(page, 'Levels').click();
  await expect(picker(page)).toBeVisible();
  await page.goBack();
  await expect(tiles(page).first()).toBeVisible();
  expect(await position(page)).toEqual(played);
  await page.goForward();
  await expect(picker(page)).toBeVisible();
});

test('a chosen hand keeps its moves through the picker and Play again', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tanyao.basics', 'seen'));
  await page.goto('./');
  await page.getByRole('button', { name: '1. Baby' }).click();
  await drawn(page).click();
  await reloadsTheSame(page);
  await page.goBack();
  await expect(picker(page)).toBeVisible();
  await page.goForward();
  await expect(tiles(page).first()).toBeVisible();
  expect(moves(page)).toHaveLength(1);

  while (await drawn(page).isVisible()) await drawn(page).click();
  const first = page.url();
  await button(page, 'Play again').click();
  await expect(tiles(page).first()).toBeVisible();
  await expect.poll(() => page.url()).not.toBe(first);
  expect(moves(page)).toBeNull();
});

for (const damaged of ['zz', '0!', 'w', 'k0', '0rr', '0'.repeat(40), '%3Cb%3E']) {
  test(`moves of "${damaged}" start the hand from the beginning`, async ({ page }) => {
    await page.goto('./?level=riichi&seed=123');
    const fresh = await position(page);
    await page.goto(`./?level=riichi&seed=123&moves=${damaged}`);
    await expect(tiles(page).first()).toBeVisible();
    expect(await position(page)).toEqual(fresh);
    await expect.poll(() => moves(page)).toBeNull();
    await drawn(page).click();
    await expect.poll(() => moves(page)).toBe('d');
  });
}

test('a restored hand shows no old message, mark or call, and nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const still = async () => {
    await expect(tiles(page).first()).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(message(page)).toHaveText(/^(Hand locked)?$/);
    await expect(page.locator('.call, .hit, .tile--best, .button--missed')).toHaveCount(0);
    await expect(page.locator('.feedback-said')).toHaveText('');
  };
  await open(page, LONG);
  await button(page, 'Win').click();
  await expect(message(page)).not.toHaveText('');
  await page.reload();
  await still();

  // A Kan, which turns a new dora indicator, and Riichi, which is called.
  await button(page, 'Kan').click();
  await page.reload();
  await still();
  await drawn(page).click();
  await button(page, 'Riichi').click();
  await drawn(page).click();
  await page.reload();
  await still();

  // What is played from here on moves as ever.
  await drawn(page).click();
  await expect(page.locator('.hit')).toHaveCount(1);
});

test('a result returned to is simply there, and a new win is still revealed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, { hand: '234m567m23p678s55s', draws: '1p' });
  await button(page, 'Riichi').click();
  await button(page, 'Win').click();
  await expect(page.locator('.call--tsumo')).toHaveCount(1);
  await page.reload();
  await expect(title(page)).toHaveText('Complete');
  await expect(page.locator('.call')).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
