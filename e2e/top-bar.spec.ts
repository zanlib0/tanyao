/** One top bar on every screen but the road: the same arrow, in the same place. */
import { expect, test, type Page } from '@playwright/test';
import { answerDrill } from './answerDrill';

/** A phone upright, two on their sides, and a desktop. */
const SIZES = [[360, 740], [640, 360], [844, 390], [1280, 720]] as const;

// Scrollbars that take room, as on most desktops: only some screens have one.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });

/** The bar of the screen in front, which is the review's while that is open. */
const bar = (page: Page) =>
  page.evaluate(() => {
    const front = document.querySelector('dialog[open]') ?? document.body;
    const header = front.querySelector('.bar')!;
    const box = (element: Element) => element.getBoundingClientRect();
    const arrow = box(header.querySelector('.bar__back')!);
    const parts = [...header.querySelectorAll('.bar__back, .bar__end .button, .switch, .status__item, .bar__count')];
    // The title is shown whole or not at all.
    const heading = header.querySelector('.bar__name')!;
    const word = heading.firstElementChild!;
    const shown = box(word).top < box(heading).bottom - 1;
    if (shown) parts.push(word);

    const faults: string[] = [];
    if (shown && box(word).right > box(heading).right + 0.5) faults.push('title cut off');
    for (const [at, part] of parts.entries()) {
      const its = box(part);
      const name = part.getAttribute('aria-label') ?? part.textContent;
      if (its.left < 0 || its.top < 0 || its.right > document.documentElement.clientWidth) {
        faults.push(`${name} off screen`);
      }
      // A button too small for its word.
      if (part.scrollWidth > part.clientWidth + 1 && part.matches('.button')) faults.push(`${name} cut off`);
      for (const other of parts.slice(at + 1)) {
        const b = box(other);
        if (its.left < b.right - 0.5 && b.left < its.right - 0.5 && its.top < b.bottom - 0.5 && b.top < its.bottom - 0.5) {
          faults.push(`${name} over ${other.getAttribute('aria-label') ?? other.textContent}`);
        }
      }
    }
    const count = header.querySelector('.bar__count');
    return {
      // From the arrow to the start of the title.
      gap: shown ? box(word).left - arrow.right : 0,
      arrow: { x: arrow.x, y: arrow.y, width: arrow.width, height: arrow.height },
      offCentre: count ? Math.abs(box(count).left + box(count).width / 2 - (box(header).left + box(header).width / 2)) : 0,
      faults,
    };
  });

/** Goes through every screen that has the bar, and looks at each in turn. */
async function tour(page: Page, look: (screen: string) => Promise<void>) {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ hand: '123456789m1p', draws: '5s1p' }],
  });
  await page.goto('./');
  await button(page, 'Basics').click();
  await expect(button(page, 'Levels')).toHaveCount(1);
  await look('basics');
  await button(page, 'Levels').click();

  await button(page, 'Tiles: characters').click();
  await look('tile guide');
  await button(page, 'Levels').click();

  await button(page, 'Memory drill: characters').click();
  await look('memory drill round');
  await answerDrill(page);
  await look('memory drill done');
  await button(page, 'Levels').click();

  for (const name of ['Scoring a hand', 'Counting han', 'Counting fu', 'From fu to points']) {
    await button(page, name).click();
    await look(name);
    await button(page, 'Levels').click();
  }
  for (const name of ['Fu drill: pieces', 'Fu drill: hands', 'Points drill']) {
    await button(page, name).click();
    await look(`${name} round`);
    await button(page, 'Levels').click();
  }

  await button(page, 'Hand builder: Baby').click();
  await look('table');
  // One discard, so that there is something to review.
  await page.getByRole('button', { name: /just drawn$/ }).click();
  await button(page, 'Win').click();
  await expect(button(page, 'New hand')).toBeVisible();
  await look('result');
  await button(page, 'Review').click();
  await look('discard review');
  await button(page, 'Back').click();
  await expect(button(page, 'New hand')).toBeVisible();
}

for (const [width, height] of SIZES) {
  test(`the arrow stays put from screen to screen at ${width}x${height}, and the bar fits`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    let first: Awaited<ReturnType<typeof bar>>['arrow'] | undefined;
    await tour(page, async (screen) => {
      await page.evaluate(() => document.fonts.ready);
      const seen = await bar(page);
      first ??= seen.arrow;
      expect(seen.arrow, screen).toEqual(first);
      expect(seen.faults, screen).toEqual([]);
      expect(seen.gap, screen).toBeLessThan(2);
      if (width >= 512) expect(seen.offCentre, screen).toBeLessThan(1);
    });
  });
}

test('the arrow stays put in Riichi too, and nothing overlaps with four Kans', async ({ page }) => {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ hand: '1111m2222p3333s4s', draws: '4s', replacements: '44s99m', seat: 'south' as const }],
  });
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    await button(page, 'Counting fu').click();
    const { arrow } = await bar(page);
    await page.goto('./?level=riichi&seed=1');
    await expect(button(page, 'Levels')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (let kan = 0; kan <= 4; kan++) {
      if (kan > 0) {
        await button(page, 'Kan').click();
        const choice = page.locator('.actions--choose button').first();
        if (await choice.isVisible()) await choice.click();
        await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
      }
      const seen = await bar(page);
      expect(seen.arrow, `${width}x${height}, ${kan} Kans`).toEqual(arrow);
      expect(seen.faults, `${width}x${height}, ${kan} Kans`).toEqual([]);
    }
  }
});

test('the bar stays in view while the basics, the drills and the review scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 360 });
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ hand: '147m258p369s1p', draws: '9m' }],
  });
  const stays = async (scroller: string | null, screen: string) => {
    const before = (await bar(page)).arrow;
    const scrolled = await page.evaluate((selector) => {
      const element = selector ? document.querySelector(selector)! : document.documentElement;
      element.scrollTop = element.scrollHeight;
      return element.scrollTop;
    }, scroller);
    expect(scrolled, screen).toBeGreaterThan(50);
    expect((await bar(page)).arrow, screen).toEqual(before);
    await expect(button(page, scroller ? 'Back' : 'Levels')).toBeInViewport({ ratio: 1 });
  };
  await page.goto('./');
  for (const name of ['Basics', 'Tiles: characters', 'Counting fu']) {
    await button(page, name).click();
    await stays(null, name);
    await button(page, 'Levels').click();
  }
  await page.goto('./?level=baby&seed=1');
  for (let turn = 1; turn <= 30; turn++) await page.getByRole('button', { name: /just drawn$/ }).click();
  await button(page, 'Review').click();
  await stays('dialog[open]', 'review');
});

/**
 * Shift+Tab from the end of the page back to the arrow. Returns what was reached,
 * and which of those were under the bar or had their ring cut into by it.
 */
async function backwards(page: Page) {
  // From the last stop on the page, scrolled to the bottom.
  await page.evaluate(() => {
    const front = document.querySelector('dialog[open]') ?? document.body;
    const stops = [...front.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]')];
    stops.filter((stop) => stop.tabIndex >= 0 && !(stop as HTMLButtonElement).disabled).at(-1)!.focus();
    for (const scroller of [document.documentElement, front]) scroller.scrollTop = scroller.scrollHeight;
  });
  const seen: string[] = [];
  const hidden: string[] = [];
  for (let step = 0; step < 60; step++) {
    await page.keyboard.press('Shift+Tab');
    const stop = await page.evaluate(() => {
      const element = document.activeElement!;
      const front = document.querySelector('dialog[open]') ?? document.body;
      const bar = front.querySelector('.topbar')!;
      const style = getComputedStyle(element);
      const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
      return {
        name: element.getAttribute('aria-label') ?? element.textContent,
        arrow: element.matches('.bar__back'),
        hidden:
          !bar.contains(element) &&
          element.getBoundingClientRect().top - ring < bar.getBoundingClientRect().bottom - 0.5,
      };
    });
    if (stop.arrow) return { seen, hidden };
    seen.push(stop.name!);
    if (stop.hidden) hidden.push(stop.name!);
  }
  throw new Error('The arrow was not reached');
}

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`going back through the review by keyboard at ${width}x${height}, nothing goes under the bar`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((hook) => (window.tanyaoTest = hook), {
      deals: [{ hand: '147m258p369s1p', draws: '9m' }],
    });
    await page.goto('./?level=baby&seed=1');
    for (let turn = 1; turn <= 30; turn++) await page.getByRole('button', { name: /just drawn$/ }).click();
    await button(page, 'Review').click();
    const { seen, hidden } = await backwards(page);
    expect(seen.length).toBeGreaterThanOrEqual(30);
    expect(hidden).toEqual([]);
  });
}

test('a drill round by keyboard: nothing goes under the bar, and the arrow leaves', async ({ page }) => {
  // So short that the round scrolls its first answers under the bar.
  await page.setViewportSize({ width: 360, height: 260 });
  await page.goto('./');
  await button(page, 'Memory drill: characters').press('Enter');
  await expect(page.getByRole('status')).toHaveText('9 left');
  const { seen, hidden } = await backwards(page);
  expect(seen.length).toBeGreaterThanOrEqual(8);
  expect(hidden).toEqual([]);
  await expect(button(page, 'Levels')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(road(page)).toBeVisible();
});

test('going back up a guide by keyboard, what is reached comes out from under the bar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 360 });
  await page.goto('./');
  for (const [name, stops] of [['Tiles: characters', 0], ['A whole game', 8]] as const) {
    await button(page, name).click();
    const { seen, hidden } = await backwards(page);
    // A whole game has its replay, payment diagram and way on. The guide to tiles has only its way on, at the end.
    expect(seen.length, name).toBeGreaterThanOrEqual(stops);
    expect(hidden, name).toEqual([]);
    await page.keyboard.press('Enter');
  }
});
