/** The home screen: a road through the chapters and the levels. */
import { expect, test, type Page } from '@playwright/test';
import { answerDrill, answerTyped } from './answerDrill';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const stops = (page: Page) => road(page).getByRole('button');
const stop = (page: Page, name: string) => road(page).getByRole('button', { name, exact: true });
const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
const boxes = (page: Page) => road(page).getByRole('checkbox');
const box = (page: Page, name: string) => road(page).getByRole('checkbox', { name: `Done: ${name}`, exact: true });
const names = (page: Page) =>
  road(page)
    .getByRole('checkbox', { checked: true })
    .evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')!.replace('Done: ', '')));

const PARTS = {
  Baby: ['Basics', 'Tiles: characters', 'Memory drill: characters', 'Playing Baby', 'Tile efficiency', 'Hand builder: Baby'],
  Junior: ['Tiles: dragons', 'Memory drill: dragons', 'Playing Junior', 'Dora', 'Junior yaku', 'Hand builder: Junior'],
  Family: ['Playing Family', 'Family yaku', 'Hand builder: Family'],
  Riichi: ['Tiles: winds', 'Memory drill: winds', 'Playing Riichi', 'Kan', 'Riichi yaku', 'A whole game', 'Hand builder: Riichi', 'Strategy: optional'],
  'Hand scoring': ['Scoring a hand', 'Counting han', 'Counting fu', 'Fu drill: pieces', 'Fu drill: hands', 'From fu to points', 'Points drill'],
};
// Welcome is on the road before the parts.
const ALL = ['Welcome', ...Object.values(PARTS).flat()];

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('one road in four parts, each with its stops in order and its level last, then Hand scoring', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['1 Baby', '2 Junior', '3 Family', '4 Riichi', 'Hand scoring optional']);
  await expect(page.getByText('Score a hand yourself, without a phone app.')).toBeVisible();
  await expect(stop(page, 'Hand builder: Riichi')).toHaveAccessibleDescription('Winds, Thirteen Orphans and Kan dora.');
  for (const [part, expected] of Object.entries(PARTS)) {
    const found = page.getByRole('list', { name: part, exact: true }).getByRole('button');
    await expect(found).toHaveCount(expected.length);
    for (const [at, name] of expected.entries()) await expect(found.nth(at)).toHaveAccessibleName(name);
  }
  await expect(stop(page, 'Hand builder: Junior')).toHaveAccessibleDescription(/^Dragons/);
});

for (const [width, height] of [[360, 740], [740, 360], [1280, 720]] as const) {
  test(`the road runs straight down, with the levels its largest stops, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const boxes = await stops(page).evaluateAll((all) =>
      all.map((each) => {
        const { top, bottom, height } = each.getBoundingClientRect();
        const marker = each.parentElement!.querySelector('.stop__marker')!.getBoundingClientRect();
        return { top, bottom, height, middle: marker.left + marker.width / 2, level: each.matches('.level') };
      }),
    );
    expect(boxes).toHaveLength(ALL.length);
    const tallest = Math.max(...boxes.filter(({ level }) => !level).map((box) => box.height));
    for (const [at, box] of boxes.entries()) {
      expect(box.middle).toBeCloseTo(boxes[0]!.middle, 0);
      expect(box.height).toBeGreaterThanOrEqual(44);
      if (box.level) expect(box.height).toBeGreaterThan(tallest * 1.5);
      if (at > 0) expect(box.top).toBeGreaterThanOrEqual(boxes[at - 1]!.bottom);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`a drill is told from a guide and a level by more than colour, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const look = (name: string) =>
      stop(page, name).evaluate((element) => {
        const sign = element.querySelector('.stop__sign')!;
        return {
          border: getComputedStyle(sign).borderTopStyle,
          height: sign.getBoundingClientRect().height,
          tiles: sign.querySelectorAll('.tile').length,
          arrows: sign.querySelectorAll('.stop__arrow').length,
          // On one line.
          words: Math.max(...[...sign.querySelectorAll(':scope > span:not([aria-hidden])')].map((word) => word.getClientRects().length)),
        };
      });
    for (const set of ['characters', 'dragons', 'winds']) {
      const guide = await look(`Tiles: ${set}`);
      const drill = await look(`Memory drill: ${set}`);
      expect(guide).toMatchObject({ border: 'none', tiles: 0, arrows: 1 });
      expect(drill).toMatchObject({ border: 'dashed', tiles: 1, arrows: 0, words: 1 });
      // Lighter than a level.
      expect(drill.height).toBeLessThan((await look('Hand builder: Baby')).height / 1.5);
    }
    for (const name of ['Fu drill: pieces', 'Fu drill: hands', 'Points drill']) {
      const drill = await look(name);
      expect(drill).toMatchObject({ border: 'dashed', arrows: 0, words: 1 });
      expect(drill.height).toBeLessThan((await look('Hand builder: Baby')).height / 1.5);
    }
  });
}

test('every stop opens at any time, unticked, and is where ← returns', async ({ page }) => {
  await page.goto('./');
  await expect(boxes(page)).toHaveCount(ALL.length);
  for (const name of [...ALL].reverse()) {
    await stop(page, name).click();
    await button(page, 'Levels').click();
    await expect(stop(page, name)).toBeFocused();
    await expect(stop(page, name)).toBeInViewport({ ratio: 1 });
    expect(await names(page)).toEqual([]);
  }
});

test('a click on a checkbox ticks or unticks it, opens nothing, and survives a reload', async ({ page }) => {
  await page.goto('./');
  for (const name of ALL) await box(page, name).click();
  expect(await names(page)).toEqual(ALL);
  await expect(page.getByRole('heading', { name: 'Tanyao', level: 1 })).toBeVisible();
  await box(page, 'Dora').click();
  const rest = ALL.filter((name) => name !== 'Dora');
  expect(await names(page)).toEqual(rest);
  await page.reload();
  expect(await names(page)).toEqual(rest);
  // Opening a ticked stop leaves it ticked.
  await stop(page, 'Counting fu').click();
  await button(page, 'Levels').click();
  expect(await names(page)).toEqual(rest);
});

test('a ticked stop is marked by a tick, not by colour alone', async ({ page }) => {
  await page.goto('./');
  const tick = (name: string) => box(page, name).locator('~ .stop__marker path');
  await expect(tick('Counting fu')).toBeHidden();
  await box(page, 'Counting fu').click();
  await expect(tick('Counting fu')).toBeVisible();
  await expect(tick('Basics')).toBeHidden();
});

test('a checkbox is reached and ticked by keyboard, and shows that it has the focus', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(box(page, 'Welcome')).toBeFocused();
  await expect(box(page, 'Welcome')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Space');
  await expect(box(page, 'Welcome')).toBeChecked();
  await page.keyboard.press('Space');
  await expect(box(page, 'Welcome')).not.toBeChecked();
  await page.keyboard.press('Tab');
  await expect(stop(page, 'Welcome')).toBeFocused();
});

test('a checkbox responds to hover', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'needs a mouse');
  await page.goto('./');
  const look = () =>
    box(page, 'Basics').evaluate((input) => {
      const ring = getComputedStyle(input.nextElementSibling!);
      return [getComputedStyle(input).backgroundImage, ring.stroke];
    });
  const still = await look();
  await box(page, 'Basics').hover();
  await expect.poll(look).not.toEqual(still);
});

test('at 360px each checkbox has room of its own to be pressed', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./');
  const areas = await road(page)
    .locator('input, button')
    .evaluateAll((all) =>
      all.map((each) => {
        const { left, right, top, bottom } = each.getBoundingClientRect();
        return { left, right, top, bottom, checkbox: each.matches('input') };
      }),
    );
  for (const [at, area] of areas.entries()) {
    if (!area.checkbox) continue;
    expect(area.left).toBeGreaterThanOrEqual(0);
    expect(area.right - area.left).toBeGreaterThanOrEqual(44);
    expect(area.bottom - area.top).toBeGreaterThanOrEqual(44);
    for (const [other, next] of areas.entries()) {
      if (other === at) continue;
      const apart =
        area.right <= next.left || next.right <= area.left || area.bottom <= next.top + 0.5 || next.bottom <= area.top + 0.5;
      expect(apart, `${at} and ${other}`).toBe(true);
    }
  }
});

test('each page leads on to the next stop, down to every level and through Hand scoring', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('./');
  for (const part of Object.values(PARTS)) {
    // The optional page after the last level is opened from the road alone.
    const names = part.filter((name) => name !== 'Strategy: optional');
    await stop(page, names[0]!).click();
    for (const next of names.slice(1)) {
      await button(page, `Next ${next}`).click();
      await expect(button(page, `Next ${next}`)).toHaveCount(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      // A drill has its way on once it is done.
      if (next.startsWith('Memory drill') || next === 'Fu drill: pieces') await answerDrill(page);
      if (next === 'Fu drill: hands' || next === 'Points drill') await answerTyped(page);
    }
    if (names.at(-1)!.startsWith('Hand builder')) await expect(hand(page)).toBeVisible();
    // The optional part has no level, and nothing after its last drill.
    else {
      await expect(page.getByRole('heading', { name: 'All counted' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Next / })).toHaveCount(0);
    }
    // The pages before it are not steps back: the road is, at the stop just left.
    await page.goBack();
    await expect(stop(page, names.at(-1)!)).toBeFocused();
    await expect(stop(page, names.at(-1)!)).toBeInViewport({ ratio: 1 });
  }
});

test('part of the way along, ← and Back return to the page just left, not the one opened', async ({ page }) => {
  await page.goto('./');
  for (const back of [() => button(page, 'Levels').click(), () => page.goBack()]) {
    await stop(page, 'Counting fu').click();
    await button(page, 'Next Fu drill: pieces').click();
    await back();
    await expect(stop(page, 'Fu drill: pieces')).toBeFocused();
    await expect(stop(page, 'Fu drill: pieces')).toBeInViewport({ ratio: 1 });
  }
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`each level's name and tiles stay within its sign, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    for (const sign of await road(page).locator('.level .stop__sign').all()) {
      const spill = await sign.evaluate((element) => {
        const outer = element.getBoundingClientRect();
        const name = element.querySelector('.level__name')!.getBoundingClientRect();
        const tiles = [...element.querySelectorAll('.level__tile')].map((tile) => tile.getBoundingClientRect());
        return [name, ...tiles].filter(
          (box) => box.left < outer.left || box.right > outer.right || box.top < outer.top || box.bottom > outer.bottom,
        ).length + tiles.filter((tile) => tile.left < name.right).length;
      });
      expect(spill).toBe(0);
    }
  });
}

test('the way to the last level fits beside the title on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./');
  const header = page.locator('.home__head');
  const bare = (await header.boundingBox())!.height;
  for (const level of ['Baby', 'Junior', 'Family', 'Riichi']) {
    await page.evaluate((id) => localStorage.setItem('tanyao.level', id), level.toLowerCase());
    await page.reload();
    const last = header.getByRole('button', { name: `Hand builder: ${level}`, exact: true });
    await expect(last).toHaveText(`Hand builder: ${level}`);
    expect((await last.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect((await header.boundingBox())!.height).toBe(bare);
  }
});

test('a returning player has their last level at the top', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./');
  const header = page.locator('.home__head');
  // The header is there to be looked in, with no way to a level yet.
  await expect(header.getByRole('heading', { name: 'Tanyao' })).toBeVisible();
  await expect(header.getByRole('button')).toHaveCount(0);
  await page.goto('./?level=riichi&seed=123');
  await expect(hand(page)).toBeVisible();
  await page.goto('./');
  await expect(stop(page, 'Hand builder: Riichi')).toHaveAttribute('aria-current', 'true');
  const last = header.getByRole('button', { name: 'Hand builder: Riichi' });
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(hand(page)).toBeVisible();
  expect(page.url()).toMatch(/level=riichi&seed=\d+/);
});

test('a tick put on Fu before it was split stays on Counting fu', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('tanyao.ticked', 'fu'));
  await page.reload();
  expect(await names(page)).toEqual(['Counting fu']);
});

test('what was opened before there were checkboxes is not ticked', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.setItem('tanyao.opened', 'basics,fu');
    localStorage.setItem('tanyao.basics', 'seen');
    localStorage.setItem('tanyao.level', 'junior');
  });
  await page.reload();
  await expect(stop(page, 'Hand builder: Junior')).toHaveAttribute('aria-current', 'true');
  expect(await names(page)).toEqual([]);
});

test('with storage refused, the ticks last until the page is closed', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Refused', 'SecurityError');
      },
    });
  });
  await page.goto('./');
  await box(page, 'Basics').click();
  await box(page, 'Hand builder: Baby').click();
  await stop(page, 'Hand builder: Baby').click();
  await expect(hand(page)).toBeVisible();
  await button(page, 'Levels').click();
  expect(await names(page)).toEqual(['Basics', 'Hand builder: Baby']);
});

/** Storage that is full: it can be read but not written, until `writable` is called. */
async function full(page: Page) {
  await page.evaluate(() => {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
    Object.assign(window, { writable: () => (Storage.prototype.setItem = setItem) });
  });
}
const writable = (page: Page) => page.evaluate(() => (window as unknown as { writable(): void }).writable());

test('with storage full, ticks, unticks and the last level hold until it can be written again', async ({ page }) => {
  const current = (name: string) => expect(stop(page, name)).toHaveAttribute('aria-current', 'true');
  const visit = async (name: string) => {
    await stop(page, name).click();
    await button(page, 'Levels').click();
  };
  await page.goto('./');
  await box(page, 'Basics').click();
  await visit('Hand builder: Junior');
  await full(page);

  await box(page, 'Dora').click();
  await box(page, 'Basics').click();
  await visit('Hand builder: Baby');
  expect(await names(page)).toEqual(['Dora']);
  await current('Hand builder: Baby');

  await writable(page);
  await box(page, 'Counting fu').click();
  await visit('Hand builder: Family');
  await page.reload();
  expect(await names(page)).toEqual(['Dora', 'Counting fu']);
  await current('Hand builder: Family');
});

test('two tabs keep each other’s ticks, even while one cannot write', async ({ page, context }) => {
  const other = await context.newPage();
  await page.goto('./');
  await other.goto('./');
  await box(page, 'Basics').click();
  await box(other, 'Dora').click();
  await full(page);
  await box(page, 'Counting fu').click();
  await box(other, 'Kan').click();
  await writable(page);
  await box(page, 'A whole game').click();
  await other.reload();
  expect(await names(other)).toEqual(['Basics', 'Dora', 'Kan', 'A whole game', 'Counting fu']);
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await box(page, 'Tiles: dragons').tap();
  await expect(box(page, 'Tiles: dragons')).toBeChecked();
  await box(page, 'Tiles: dragons').tap();
  await expect(box(page, 'Tiles: dragons')).not.toBeChecked();
  await stop(page, 'Tiles: dragons').tap();
  await button(page, 'Next Memory drill: dragons').tap();
  await expect(page.getByRole('heading', { name: 'Which tile is this?' })).toBeVisible();
  await button(page, 'Levels').tap();
  await stop(page, 'Playing Junior').tap();
  await expect(page.getByRole('heading', { name: 'Playing Junior', level: 1 })).toBeVisible();
  // Not on through the others: taps in one place in quick succession are a double press.
  await button(page, 'Levels').tap();
  await stop(page, 'Junior yaku').tap();
  await button(page, 'Next Hand builder: Junior').tap();
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  await button(page, 'Levels').tap();
  await expect(stop(page, 'Hand builder: Junior')).toBeFocused();
});

test('a double press does nothing on the screen it opens', async ({ page }) => {
  await page.goto('./?level=baby&seed=1');
  const place = (await button(page, 'Guide').boundingBox())!;
  const x = place.x + place.width / 2;
  const y = place.y + place.height / 2;
  // Put right where the table has its Guide button.
  const over = (name: string) =>
    button(page, name).evaluate(
      (element, box) =>
        Object.assign(element.style, {
          position: 'fixed',
          zIndex: '99',
          margin: '0',
          left: `${box.x}px`,
          top: `${box.y}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        }),
      place,
    );
  for (const [path, name] of [['/', 'Hand builder: Junior'], ['/efficiency', 'Next Hand builder: Baby']] as const) {
    await page.goto(path);
    await over(name);
    await page.mouse.dblclick(x, y);
    await expect(hand(page)).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  // A press of its own still works.
  await page.mouse.click(x, y);
  await expect(page.getByRole('dialog')).toBeVisible();
});
