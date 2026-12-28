/** The credits page, reached from a small link at the end of the road. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page) => page.getByRole('link', { name: 'Credits', exact: true });
const heading = (page: Page) => page.getByRole('heading', { name: 'Credits', level: 1 });
const road = (page: Page) => page.getByRole('heading', { name: 'Tanyao', level: 1 });
const path = (page: Page) => new URL(page.url()).pathname;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('names its three sources', async ({ page }) => {
  await page.goto('/credits');
  await expect(page.locator('main').getByRole('link')).toHaveText(['San Hako Mahjong', 'Riichi Books', 'Riichi Wiki']);
  for (const [name, href] of [
    ['San Hako Mahjong', 'https://san-hako-mahjong.blogspot.com/p/beginners-mahjong-three-easy-variants.html'],
    ['Riichi Books', 'https://dainachiba.github.io/RiichiBooks/'],
    ['Riichi Wiki', 'https://riichi.wiki'],
  ] as const) {
    await expect(page.getByRole('link', { name })).toHaveAttribute('href', href);
  }
  const main = page.locator('main');
  await expect(main).toContainText('Baby, Junior and Family levels');
  await expect(main).toContainText('Daina Chiba');
  await expect(main).toContainText('Riichi rules');
});

test('opens directly and reloads, and ← leads to the road at its link', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/credits');
  await expect(heading(page)).toBeFocused();
  await page.reload();
  await expect(heading(page)).toBeVisible();
  expect(path(page)).toBe('/credits');
  await button(page, 'Levels').click();
  await expect(road(page)).toBeVisible();
  expect(path(page)).toBe('/');
  await expect(link(page)).toBeFocused();
  await expect(link(page)).toBeInViewport({ ratio: 1 });
});

test('the link leads there, and ← and Back return to it, also after a reload', async ({ page }) => {
  await page.goto('./');
  for (const back of [() => button(page, 'Levels').click(), () => page.goBack()]) {
    for (const reload of [false, true]) {
      await link(page).click();
      await expect(heading(page)).toBeVisible();
      expect(path(page)).toBe('/credits');
      if (reload) await page.reload();
      await back();
      await expect(road(page)).toBeVisible();
      expect(path(page)).toBe('/');
      await expect(link(page)).toBeFocused();
      await expect(link(page)).toBeInViewport({ ratio: 1 });
    }
  }
  // It is no stop: nothing is marked as opened.
  await expect(page.getByText('Opened', { exact: true })).toHaveCount(0);
});

test('by keyboard: the last thing on the road, and on to the sources', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Strategy: optional').focus();
  await page.keyboard.press('Tab');
  await expect(link(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'San Hako Mahjong' })).toBeFocused();
  await page.goBack();
  await expect(link(page)).toBeFocused();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await link(page).tap();
  await expect(heading(page)).toBeVisible();
});

for (const width of [360, 1280]) {
  test(`the link is small, at the end of the road and to its right, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('./');
    const place = (await link(page).boundingBox())!;
    const last = (await button(page, 'Strategy: optional').boundingBox())!;
    expect(place.y).toBeGreaterThanOrEqual(last.y + last.height);
    expect(place.x + place.width).toBeCloseTo(last.x + last.width, 0);
    // Small to see, but not to press.
    expect(place.width).toBeGreaterThanOrEqual(44);
    expect(place.height).toBeGreaterThanOrEqual(44);
    expect(await link(page).evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeLessThan(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('no other screen has the link', async ({ page }) => {
  for (const address of ['/credits', '/strategy', '/basics', '/tiles', '/fu', '/?level=baby&seed=1']) {
    await page.goto(address);
    await expect(page.getByRole('heading').first()).toBeAttached();
    await expect(link(page)).toHaveCount(0);
  }
});

test('the second half of a double press does not follow a link', async ({ page }) => {
  await page.goto('/basics');
  const place = (await button(page, 'Levels').boundingBox())!;
  const x = place.x + place.width / 2;
  const y = place.y + place.height / 2;
  await page.goto('./');
  await page.goto('/credits');
  // The road's link put right where the arrow is, for the press that follows ←.
  await page.addStyleTag({
    content: `.home__credits { position: fixed; z-index: 99; left: ${place.x}px; top: ${place.y}px; }`,
  });
  await page.mouse.dblclick(x, y);
  await expect(road(page)).toBeVisible();
  await page.waitForTimeout(300);
  expect(path(page)).toBe('/');
});
