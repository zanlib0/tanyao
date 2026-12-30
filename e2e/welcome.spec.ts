/** The Welcome stop at the top of the road, and the way it shows a first-time player where to start. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const welcome = (page: Page) => road(page).getByRole('button', { name: 'Welcome', exact: true });
const box = (page: Page, name: string) => road(page).getByRole('checkbox', { name: `Done: ${name}`, exact: true });
const startHere = (page: Page) => page.getByText('Start here', { exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const border = (page: Page) => welcome(page).locator('.stop__sign').evaluate((sign) => getComputedStyle(sign).borderTopStyle);

/** Marked by the words and by a border, not by colour alone. */
async function marked(page: Page, yes: boolean) {
  await expect(welcome(page)).toBeVisible();
  await expect(startHere(page)).toHaveCount(yes ? 1 : 0);
  expect(await border(page)).toBe(yes ? 'solid' : 'none');
  await expect(welcome(page)).toHaveAccessibleDescription(yes ? 'Start here' : '');
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('Welcome comes first, above Baby, opens its page, and leads on to Basics or back', async ({ page }) => {
  await page.goto('./');
  await expect(road(page).getByRole('button').first()).toHaveAccessibleName('Welcome');
  const above = (await welcome(page).boundingBox())!;
  const baby = (await page.getByRole('heading', { name: '1 Baby' }).boundingBox())!;
  expect(above.y + above.height).toBeLessThanOrEqual(baby.y);

  await welcome(page).click();
  await expect(heading(page, 'Welcome')).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/welcome');
  await button(page, 'Levels').click();
  await expect(welcome(page)).toBeFocused();

  await welcome(page).click();
  await button(page, 'Next Basics').click();
  await expect(heading(page, 'Basics')).toBeVisible();
  await page.goBack();
  await expect(road(page).getByRole('button', { name: 'Basics', exact: true })).toBeFocused();
});

test('Welcome says what the course is, where to play and what its name means', async ({ page }) => {
  await page.goto('./welcome');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Welcome to Tanyao!', 'Where to play', 'What is "tanyao"?']);
  const main = page.getByRole('main');
  await expect(main).toContainText('which let you practise the core flow of drawing and discarding tiles at your own pace.');
  await expect(main).toContainText('a set of Japanese mahjong tiles');
});

test('a first-time player is shown where to start, also after only reading', async ({ page }) => {
  await page.goto('./');
  await marked(page, true);
  await welcome(page).click();
  await button(page, 'Levels').click();
  await marked(page, true);
});

for (const name of ['Welcome', 'Dora']) {
  test(`ticking ${name} takes the mark away, also after a reload; unticking brings it back`, async ({ page }) => {
    await page.goto('./');
    await box(page, name).click();
    await marked(page, false);
    await page.reload();
    await marked(page, false);
    await box(page, name).click();
    await marked(page, true);
    await page.reload();
    await marked(page, true);
  });
}

test('playing a level takes the mark away, also after a reload', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Hand builder: Junior').click();
  await button(page, 'Levels').click();
  await marked(page, false);
  await page.reload();
  await marked(page, false);
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the mark fits at ${width}x${height}, and leaves the road where it was`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const sign = (await welcome(page).locator('.stop__sign').boundingBox())!;
    const words = (await startHere(page).boundingBox())!;
    expect(words.x).toBeGreaterThan(sign.x);
    expect(words.x + words.width).toBeLessThan(sign.x + sign.width);
    expect(words.y).toBeGreaterThanOrEqual(sign.y);
    expect(words.y + words.height).toBeLessThanOrEqual(sign.y + sign.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const basics = road(page).getByRole('button', { name: 'Basics', exact: true });
    // On the page, however far the click below scrolls it.
    const place = () => basics.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const before = await place();
    await box(page, 'Dora').click();
    await expect(startHere(page)).toHaveCount(0);
    expect(await place()).toBe(before);
  });
}

test('by keyboard', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(box(page, 'Welcome')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(welcome(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Welcome')).toBeFocused();
});

test('by touch, on the words', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await startHere(page).tap();
  await expect(heading(page, 'Welcome')).toBeVisible();
  await button(page, 'Next Basics').tap();
  await expect(heading(page, 'Basics')).toBeVisible();
});
