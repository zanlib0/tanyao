/** The home screen: a road through the chapters and the levels. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const stops = (page: Page) => road(page).getByRole('button');
const stop = (page: Page, name: string) => road(page).getByRole('button', { name, exact: true });
const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
const opened = (page: Page) =>
  road(page)
    .getByRole('listitem')
    .filter({ has: page.getByText('Opened', { exact: true }) })
    .locator(':scope > button');
const names = (page: Page) =>
  opened(page).evaluateAll((all) => all.map((each) => each.getAttribute('aria-label') ?? each.textContent!.trim()));

const PARTS = {
  Baby: ['Basics', 'Tiles: characters', 'Tile efficiency', 'Playing Baby', 'Play Baby'],
  Junior: ['Tiles: dragons', 'Playing Junior', 'Dora', 'Junior yaku', 'Play Junior'],
  Family: ['Playing Family', 'Family yaku', 'Play Family'],
  Riichi: ['Tiles: winds', 'Playing Riichi', 'Kan', 'Riichi yaku', 'Fu', 'A whole game', 'Play Riichi', 'Strategy: optional'],
};
const ALL = Object.values(PARTS).flat();

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('one road in four parts, each with its stops in order and its level last', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['1 Baby', '2 Junior', '3 Family', '4 Riichi']);
  for (const [part, expected] of Object.entries(PARTS)) {
    const found = page.getByRole('list', { name: part, exact: true }).getByRole('button');
    await expect(found).toHaveCount(expected.length);
    for (const [at, name] of expected.entries()) await expect(found.nth(at)).toHaveAccessibleName(name);
  }
  await expect(stop(page, 'Play Junior')).toHaveAccessibleDescription(/^Dragons/);
});

for (const [width, height] of [[360, 740], [740, 360], [1280, 720]] as const) {
  test(`the road runs straight down, with the levels its largest stops, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const boxes = await stops(page).evaluateAll((all) =>
      all.map((each) => {
        const { top, bottom, height } = each.getBoundingClientRect();
        const marker = each.querySelector('.stop__marker')!.getBoundingClientRect();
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

test('every stop opens at any time, is marked from then on, and is where ← returns', async ({ page }) => {
  await page.goto('./');
  await expect(opened(page)).toHaveCount(0);
  // Backwards, so that nothing before a stop has been opened.
  for (const [at, name] of [...ALL].reverse().entries()) {
    await stop(page, name).click();
    await button(page, 'Levels').click();
    await expect(stop(page, name)).toBeFocused();
    await expect(stop(page, name)).toBeInViewport({ ratio: 1 });
    expect(await names(page)).toEqual(ALL.slice(ALL.length - 1 - at));
  }
  await page.reload();
  expect(await names(page)).toEqual(ALL);
});

test('an opened stop is marked by a tick, not by colour alone', async ({ page }) => {
  await page.goto('/fu');
  await page.goto('./');
  await expect(stop(page, 'Fu').locator('.stop__marker path')).toBeVisible();
  await expect(stop(page, 'Basics').locator('.stop__marker path')).toHaveCount(0);
});

test('each page leads on to the next stop, down to every level', async ({ page }) => {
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
    }
    await expect(hand(page)).toBeVisible();
    // The pages before it are not steps back: the road is, at the stop just left.
    await page.goBack();
    await expect(stop(page, names.at(-1)!)).toBeFocused();
    await expect(stop(page, names.at(-1)!)).toBeInViewport({ ratio: 1 });
  }
});

test('part of the way along, ← and Back return to the page just left, not the one opened', async ({ page }) => {
  await page.goto('./');
  for (const back of [() => button(page, 'Levels').click(), () => page.goBack()]) {
    await stop(page, 'Riichi yaku').click();
    await button(page, 'Next Fu').click();
    await button(page, 'Points').click();
    await back();
    await expect(stop(page, 'Fu')).toBeFocused();
    await expect(stop(page, 'Fu')).toBeInViewport({ ratio: 1 });
  }
});

test('a returning player has their last level at the top', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./');
  await expect(page.getByRole('banner').getByRole('button')).toHaveCount(0);
  await page.goto('./?level=riichi&seed=123');
  await expect(hand(page)).toBeVisible();
  await page.goto('./');
  await expect(stop(page, 'Play Riichi')).toHaveAttribute('aria-current', 'true');
  const last = page.locator('.home__head').getByRole('button', { name: 'Play Riichi' });
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(hand(page)).toBeVisible();
  expect(page.url()).toMatch(/level=riichi&seed=\d+/);
});

test('what was remembered before the road counts as opened', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.setItem('tanyao.basics', 'seen');
    localStorage.setItem('tanyao.level', 'junior');
  });
  await page.reload();
  expect(await names(page)).toEqual(['Basics', 'Play Junior']);
});

test('with storage refused, the marks last until the page is closed', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Refused', 'SecurityError');
      },
    });
  });
  await page.goto('./');
  await stop(page, 'Basics').click();
  await button(page, 'Levels').click();
  await stop(page, 'Play Baby').click();
  await expect(hand(page)).toBeVisible();
  await button(page, 'Levels').click();
  expect(await names(page)).toEqual(['Basics', 'Play Baby']);
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await stop(page, 'Tiles: dragons').tap();
  await button(page, 'Next Playing Junior').tap();
  await expect(page.getByRole('heading', { name: 'Playing Junior', level: 1 })).toBeVisible();
  // Not on through the others: taps in one place in quick succession are a double press.
  await button(page, 'Levels').tap();
  await stop(page, 'Junior yaku').tap();
  await button(page, 'Next Play Junior').tap();
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  await button(page, 'Levels').tap();
  await expect(stop(page, 'Play Junior')).toBeFocused();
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
          left: `${box.x}px`,
          top: `${box.y}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        }),
      place,
    );
  for (const [path, name] of [['/', 'Play Junior'], ['/baby', 'Next Play Baby']] as const) {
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
