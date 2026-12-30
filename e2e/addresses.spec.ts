import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const road = (page: Page) => heading(page, 'Tanyao');
const address = (page: Page) => {
  const { pathname, search } = new URL(page.url());
  return pathname + search;
};

const PAGES = [
  { path: '/welcome', title: 'Welcome', opener: 'Welcome' },
  { path: '/basics', title: 'Basics', opener: 'Basics' },
  { path: '/tiles', title: 'Characters', opener: 'Tiles: characters' },
  { path: '/tiles/drill', title: 'Memory drill', opener: 'Memory drill: characters' },
  { path: '/tiles/dragons', title: 'Dragons', opener: 'Tiles: dragons' },
  { path: '/tiles/dragons/drill', title: 'Memory drill', opener: 'Memory drill: dragons' },
  { path: '/tiles/winds', title: 'Winds', opener: 'Tiles: winds' },
  { path: '/tiles/winds/drill', title: 'Memory drill', opener: 'Memory drill: winds' },
  { path: '/efficiency', title: 'Tile efficiency', opener: 'Tile efficiency' },
  { path: '/baby', title: 'Playing Baby', opener: 'Playing Baby' },
  { path: '/junior', title: 'Playing Junior', opener: 'Playing Junior' },
  { path: '/dora', title: 'Dora', opener: 'Dora' },
  { path: '/junior/yaku', title: 'Junior yaku', opener: 'Junior yaku' },
  { path: '/family', title: 'Playing Family', opener: 'Playing Family' },
  { path: '/family/yaku', title: 'Family yaku', opener: 'Family yaku' },
  { path: '/riichi', title: 'Playing Riichi', opener: 'Playing Riichi' },
  { path: '/riichi/kan', title: 'Kan', opener: 'Kan' },
  { path: '/riichi/yaku', title: 'Riichi yaku', opener: 'Riichi yaku' },
  { path: '/riichi/game', title: 'A whole game', opener: 'A whole game' },
  { path: '/strategy', title: 'Strategy', opener: 'Strategy: optional' },
  { path: '/scoring', title: 'Scoring a hand', opener: 'Scoring a hand' },
  { path: '/scoring/han', title: 'Counting han', opener: 'Counting han' },
  { path: '/fu', title: 'Counting fu', opener: 'Counting fu' },
  { path: '/fu/pieces/drill', title: 'Fu drill', opener: 'Fu drill: pieces' },
  { path: '/fu/hands/drill', title: 'Fu drill', opener: 'Fu drill: hands' },
  { path: '/fu/points', title: 'Fu to points', opener: 'From fu to points' },
  { path: '/fu/points/drill', title: 'Points drill', opener: 'Points drill' },
];

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const { path, title, opener } of PAGES) {
  test(`${path} opens its page directly, reloads it, and its arrow leads to the road`, async ({ page }) => {
    // The scripts, styles, font and tiles must be found from a nested address too.
    const problems: string[] = [];
    page.on('console', (entry) => entry.type() === 'error' && problems.push(entry.text()));
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    const shown = async () => {
      await expect(heading(page, title)).toBeVisible();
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
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await expect(button(page, opener)).toBeFocused();
  });
}

test("the road's stops lead to the addresses, and Back, Forward and reload keep to them", async ({
  page,
}) => {
  await page.goto('./');
  for (const { path, title, opener } of PAGES) {
    await button(page, opener).click();
    await expect(heading(page, title)).toBeVisible();
    expect(address(page)).toBe(path);
    await page.goBack();
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await page.goForward();
    await expect(heading(page, title)).toBeVisible();
    expect(address(page)).toBe(path);
    await page.reload();
    await expect(heading(page, title)).toBeVisible();
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
  }
});

test('the address of the old Hands set opens Counting fu, and stays', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/fu/hands');
  await expect(heading(page, 'Counting fu')).toBeVisible();
  expect(address(page)).toBe('/fu/hands');
  await button(page, 'Levels').click();
  await expect(road(page)).toBeVisible();
  await expect(button(page, 'Counting fu')).toBeFocused();
});

test('the address that once came before a first hand still opens the basics', async ({ page }) => {
  await page.goto('/basics?level=family');
  await expect(heading(page, 'Basics')).toBeVisible();
  await button(page, 'Next Tiles: characters').click();
  await expect(heading(page, 'Characters')).toBeVisible();
  expect(address(page)).toBe('/tiles');
});

test('an unknown address shows the road', async ({ page }) => {
  for (const path of ['/nothing', '/fu/nothing', '/fu/hands/more', '/nothing?level=baby&seed=1']) {
    await page.goto(path);
    await expect(road(page)).toBeVisible();
    await expect.poll(() => address(page)).toBe('/');
  }
});

// Netlify cannot be tried here: its rule must at least be in what gets deployed.
test('the built site carries the rule that serves the app at every address', async ({ request }) => {
  const rules = await (await request.get('/_redirects')).text();
  expect(rules).toMatch(/^\/\*\s+\/index\.html\s+200$/m);
});
