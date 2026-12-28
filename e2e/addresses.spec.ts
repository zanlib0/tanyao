import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const picker = (page: Page) => heading(page, 'Tanyao');
const chosen = (page: Page) => page.getByRole('group', { name: 'Set' }).locator('[aria-pressed="true"]');
const address = (page: Page) => {
  const { pathname, search } = new URL(page.url());
  return pathname + search;
};

const PAGES = [
  { path: '/basics', title: 'Basics', opener: 'Basics', set: null },
  { path: '/tiles', title: 'Tiles', opener: 'Tiles', set: null },
  { path: '/fu', title: 'Fu', opener: 'Fu', set: 'Pieces' },
  { path: '/fu/hands', title: 'Fu', opener: 'Fu', set: 'Hands' },
  { path: '/fu/points', title: 'Fu', opener: 'Fu', set: 'Points' },
];

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const { path, title, opener, set } of PAGES) {
  test(`${path} opens its page directly, reloads it, and its arrow leads to the picker`, async ({ page }) => {
    // The scripts, styles, font and tiles must be found from a nested address too.
    const problems: string[] = [];
    page.on('console', (entry) => entry.type() === 'error' && problems.push(entry.text()));
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    const shown = async () => {
      await expect(heading(page, title)).toBeVisible();
      if (set) await expect(chosen(page)).toHaveText(set);
      expect(address(page)).toBe(path);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const images = [...document.querySelectorAll('img')];
            return images.every((image) => image.complete && image.naturalWidth > 0);
          }),
        )
        .toBe(true);
      expect(await page.evaluate(() => document.fonts.check('16px "BIZ UDPGothic"'))).toBe(true);
    };

    // Opened from another site, so that there is somewhere else to go back to.
    await page.goto('about:blank');
    await page.goto(path);
    await shown();
    await page.reload();
    await shown();
    expect(problems).toEqual([]);

    await button(page, 'Levels').click();
    await expect(picker(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await expect(button(page, opener)).toBeFocused();
  });
}

test('the picker’s buttons lead to the addresses, and Back, Forward and reload keep to them', async ({
  page,
}) => {
  await page.goto('./');
  for (const { path, title, opener } of PAGES.slice(0, 3)) {
    await button(page, opener).click();
    await expect(heading(page, title)).toBeVisible();
    expect(address(page)).toBe(path);
    await page.goBack();
    await expect(picker(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await page.goForward();
    await expect(heading(page, title)).toBeVisible();
    expect(address(page)).toBe(path);
    await page.reload();
    await expect(heading(page, title)).toBeVisible();
    await button(page, 'Levels').click();
    await expect(picker(page)).toBeVisible();
    expect(address(page)).toBe('/');
  }
});

test('changing set changes the address, and one step Back still leads to the picker', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Fu').click();
  for (const [name, path] of [
    ['Hands', '/fu/hands'],
    ['Points', '/fu/points'],
    ['Pieces', '/fu'],
    ['Points', '/fu/points'],
  ] as const) {
    await button(page, name).click();
    await expect(chosen(page)).toHaveText(name);
    await expect(button(page, name)).toBeFocused();
    expect(address(page)).toBe(path);
  }
  await page.reload();
  await expect(chosen(page)).toHaveText('Points');
  await page.goBack();
  await expect(picker(page)).toBeVisible();
  expect(address(page)).toBe('/');
  await page.goForward();
  await expect(chosen(page)).toHaveText('Points');
  await button(page, 'Levels').click();
  await expect(picker(page)).toBeVisible();
});

test('after a change of set on a page opened directly, the arrow stays in the app', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/fu');
  await button(page, 'Hands').click();
  expect(address(page)).toBe('/fu/hands');
  await button(page, 'Levels').click();
  await expect(picker(page)).toBeVisible();
  expect(address(page)).toBe('/');
});

test('a new player’s basics page keeps the chosen level in its address', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: '2. Junior' }).click();
  await expect(heading(page, 'Basics')).toBeVisible();
  expect(address(page)).toBe('/basics?level=junior');
  await page.reload();
  await button(page, 'Play Junior').click();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
  expect(address(page)).toMatch(/^\/\?level=junior&seed=\d+$/);
});

test('a basics address with a level, opened directly, leads to a hand of it', async ({ page }) => {
  await page.goto('/basics?level=family');
  await button(page, 'Play Family').click();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
  expect(address(page)).toMatch(/^\/\?level=family&seed=\d+$/);
});

test('an unknown address shows the level picker', async ({ page }) => {
  for (const path of ['/nothing', '/fu/nothing', '/fu/hands/more', '/nothing?level=baby&seed=1']) {
    await page.goto(path);
    await expect(picker(page)).toBeVisible();
    await expect.poll(() => address(page)).toBe('/');
  }
});

// Netlify cannot be tried here: its rule must at least be in what gets deployed.
test('the built site carries the rule that serves the app at every address', async ({ request }) => {
  const rules = await (await request.get('/_redirects')).text();
  expect(rules).toMatch(/^\/\*\s+\/index\.html\s+200$/m);
});
