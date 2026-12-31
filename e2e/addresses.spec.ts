import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const road = (page: Page) => heading(page, 'Tanyao');
const address = (page: Page) => {
  const { pathname, search } = new URL(page.url());
  return pathname + search;
};

type Route = {
  path: string;
  title: string;
  opener: string;
  link?: boolean;
};

const PAGES: Route[] = [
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
  { path: '/fu/pieces/drill', title: 'Fu drill: pieces', opener: 'Fu drill: pieces' },
  { path: '/fu/hands/drill', title: 'Fu drill: hands', opener: 'Fu drill: hands' },
  { path: '/fu/points', title: 'Fu to points', opener: 'From fu to points' },
  { path: '/fu/points/drill', title: 'Points drill', opener: 'Points drill' },
  { path: '/credits', title: 'Credits', opener: 'Credits', link: true },
];

const openerOf = (page: Page, route: Route) =>
  route.link ? page.getByRole('link', { name: route.opener, exact: true }) : button(page, route.opener);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('every route opens directly, loads assets and fonts cleanly, reloads, and returns to the road', async ({
  page,
}) => {
  // The scripts, styles, font and tiles must be found from nested addresses too.
  const problems: string[] = [];
  let current = '';
  page.on('console', (entry) => entry.type() === 'error' && problems.push(`${current}: ${entry.text()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${current}: ${response.status()} ${response.url()}`);
  });

  const shown = async (route: Route) => {
    await expect(heading(page, route.title)).toBeVisible();
    expect(address(page)).toBe(route.path);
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

  for (const route of PAGES) {
    current = route.path;
    await page.goto(route.path);
    await shown(route);
    await page.reload();
    await shown(route);

    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await expect(openerOf(page, route)).toBeFocused();
  }
  expect(problems).toEqual([]);
});

test('representative stops keep Back, Forward and reload on their addresses', async ({ page }) => {
  const sample: Route[] = [
    PAGES.find((r) => r.path === '/basics')!,
    PAGES.find((r) => r.path === '/riichi/yaku')!,
    PAGES.find((r) => r.path === '/tiles/dragons/drill')!,
    PAGES.find((r) => r.path === '/credits')!,
  ];
  await page.goto('./');
  for (const route of sample) {
    await openerOf(page, route).click();
    await expect(heading(page, route.title)).toBeVisible();
    expect(address(page)).toBe(route.path);
    await page.goBack();
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await page.goForward();
    await expect(heading(page, route.title)).toBeVisible();
    expect(address(page)).toBe(route.path);
    await page.reload();
    await expect(heading(page, route.title)).toBeVisible();
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
    expect(address(page)).toBe('/');
    await expect(openerOf(page, route)).toBeFocused();
  }
});

test('legacy aliases and unknown addresses behave as expected', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/fu/hands');
  await expect(heading(page, 'Counting fu')).toBeVisible();
  expect(address(page)).toBe('/fu/hands');
  await button(page, 'Levels').click();
  await expect(road(page)).toBeVisible();
  await expect(button(page, 'Counting fu')).toBeFocused();

  await page.goto('/basics?level=family');
  await expect(heading(page, 'Basics')).toBeVisible();
  await button(page, 'Next Tiles: characters').click();
  await expect(heading(page, 'Characters')).toBeVisible();
  expect(address(page)).toBe('/tiles');

  for (const path of ['/nothing', '/fu/nothing', '/fu/hands/more', '/nothing?level=baby&seed=1']) {
    await page.goto(path);
    await expect(road(page)).toBeVisible();
    await expect.poll(() => address(page)).toBe('/');
  }
});
