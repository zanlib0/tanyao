/** A phone on its side: the table stays still, with everything on it. */
import { expect, test, type Page } from '@playwright/test';
import type { FixedDeal, LevelId } from '../src/rules';

const SIZES = [
  [640, 300],
  [667, 331],
  [640, 360],
  [740, 360],
  [844, 390],
  [915, 412],
  [932, 430],
] as const;

test.use({ hasTouch: true });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const drawn = (page: Page) =>
  page.getByRole('group', { name: 'Your hand', exact: true }).getByRole('button', { name: /just drawn$/ });

/**
 * How far the page scrolls, and what is not wholly on the screen: tiles, calls,
 * the bar under the drawn tile and the ring round a missed "Win".
 */
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const root = document.documentElement;
    const across = root.scrollWidth - root.clientWidth;
    const down = root.scrollHeight - root.clientHeight;
    if (across > 0) found.push(`scrolls ${across}px sideways`);
    if (down > 0) found.push(`scrolls ${down}px down`);
    const inside = (box: { left: number; top: number; right: number; bottom: number }) =>
      box.left >= -0.5 &&
      box.top >= -0.5 &&
      box.right <= root.clientWidth + 0.5 &&
      box.bottom <= root.clientHeight + 0.5;
    for (const element of document.querySelectorAll(
      '.river .tile, .holding .tile, .actions .tile, .actions .button',
    )) {
      const label = element.getAttribute('aria-label') ?? element.textContent;
      const box = (element.querySelector('.tile__box') ?? element).getBoundingClientRect();
      if (!inside(box)) found.push(`off screen: ${label}`);
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      if (!top || !element.contains(top)) found.push(`covered: ${label}`);
    }
    const tile = document.querySelector('.hand .tile--drawn .tile__box');
    if (tile) {
      const bar = getComputedStyle(tile, '::after');
      const box = tile.getBoundingClientRect();
      const bottom = box.top + parseFloat(bar.top) + parseFloat(bar.height);
      if (!inside({ left: box.left, top: box.top, right: box.right, bottom })) {
        found.push('bar under the drawn tile cut off');
      }
    }
    const missed = document.querySelector('.button--missed');
    if (missed) {
      // The ring is set out from inside the button's border.
      const out =
        -parseFloat(getComputedStyle(missed, '::after').left) -
        parseFloat(getComputedStyle(missed).borderLeftWidth);
      const box = missed.getBoundingClientRect();
      const ring = {
        left: box.left - out,
        top: box.top - out,
        right: box.right + out,
        bottom: box.bottom + out,
      };
      if (!inside(ring)) found.push('ring round Win cut off');
    }
    return found;
  });

async function still(page: Page, when: string) {
  const found: string[] = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    found.push(...(await faults(page)).map((fault) => `${width}x${height}: ${fault}`));
  }
  expect(found, when).toEqual([]);
}

// Each hand is complete once its Kans are made, so throwing the drawn tile misses a win.
const TWO_KANS: FixedDeal = { hand: '1111m2222p345s66s', draws: '7p', replacements: '89p' };
const FOUR_KANS: FixedDeal = { hand: '1111m2222p3333s4s', draws: '4s', replacements: '44s99m' };

const DEALS: [LevelId, number, FixedDeal][] = [
  ['baby', 0, { hand: '123456789m1p', draws: '1p' }],
  ['junior', 0, { hand: '123456789m345p5z', draws: '5z' }],
  ['family', 0, { hand: '123456789m345p5z', draws: '5z' }],
  ['family', 2, TWO_KANS],
  ['family', 4, FOUR_KANS],
  ['riichi', 0, { hand: '123456789m345p1z', draws: '1z', seat: 'east' }],
  ['riichi', 2, { ...TWO_KANS, seat: 'east' }],
  ['riichi', 4, { ...FOUR_KANS, seat: 'east' }],
];

for (const [level, kans, fixed] of DEALS) {
  test(`${level}, ${kans} Kans: the table does not scroll, and all of it is in reach`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
    // Held still, so that the missed win is shown for as long as it is looked at.
    await page.clock.install({ time: 0 });
    await page.goto(`./?level=${level}&seed=1`);
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(60_000);
    await still(page, 'at the deal');

    for (let kan = 1; kan <= kans; kan++) {
      await button(page, 'Kan').click();
      // Asked which, while there is more than one.
      const choice = page.locator('.actions--choose button').first();
      if (await choice.isVisible()) {
        await still(page, `choosing Kan ${kan}`);
        await choice.click();
      }
      await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
      await still(page, `after ${kan} Kans`);
    }

    await drawn(page).click();
    await page.clock.runFor(100);
    await expect(page.locator('.button--missed')).toBeVisible();
    await still(page, 'with a missed win shown');
    // The ring again, at its widest as it closes in.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const rings = await page.evaluate(() => {
      const closing = document
        .getAnimations()
        .filter((one) => one instanceof CSSAnimation && one.animationName === 'mark-ring');
      for (const one of closing) {
        one.pause();
        one.currentTime = 0;
      }
      return closing.length;
    });
    expect(rings).toBe(1);
    // Its own box is larger than the screen needs to hold at this moment; only scrolling counts.
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      const found = (await faults(page)).filter((fault) => fault.startsWith('scrolls'));
      expect(found, `${width}x${height}, as the ring closes in`).toEqual([]);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.resume();

    // The longer things said above the hand.
    await button(page, 'Win').click();
    await still(page, 'with a win refused');
    await button(page, 'Riichi').click();
    await still(page, 'choosing the Riichi discard');
    await button(page, 'Cancel Riichi').click();

    for (let turn = 2; !(await page.getByText('Last draw', { exact: true }).isVisible()); turn++) {
      await still(page, `on turn ${turn}`);
      await drawn(page).click();
    }
    await still(page, 'on the last draw');
  });
}
