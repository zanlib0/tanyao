/** A drill round is one step above its guide, for the arrow and for the browser's Back. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const left = (page: Page) => page.getByRole('status');
/** The tile drill is named by its title, and has no sets to choose from. */
const chosen = (page: Page) =>
  page
    .getByRole('group', { name: 'Set' })
    .locator('[aria-pressed="true"]')
    .or(page.getByRole('list', { name: 'Winds' }));
const path = (page: Page) => new URL(page.url()).pathname;

const SETS = [
  { path: '/tiles/winds', opener: 'Tiles: winds', set: 'Winds' },
  { path: '/fu', opener: 'Fu', set: 'Pieces' },
  { path: '/fu/hands', opener: 'Fu', set: 'Hands' },
  { path: '/fu/points', opener: 'Fu', set: 'Points' },
];

/** On the guide, with no round left running. */
async function guide(page: Page, set: string) {
  if (set === 'Winds') await expect(chosen(page)).toBeVisible();
  else await expect(chosen(page)).toHaveText(set);
  await expect(left(page)).toHaveCount(0);
}

/** Within the fu drill. */
async function choose(page: Page, set: string) {
  if (set !== 'Winds') await button(page, set).click();
}

async function start(page: Page, name = 'Start') {
  await button(page, name).click();
  await expect(left(page)).toBeVisible();
}

async function open(page: Page, { opener, set }: (typeof SETS)[number]) {
  await page.goto('about:blank');
  await page.goto('./');
  await button(page, opener).click();
  await choose(page, set);
  await guide(page, set);
}

/** Answers a round of a set with buttons to the end, learning from each miss. */
async function finish(page: Page) {
  const known = new Map<string, string>();
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  for (;;) {
    const count = parseInt(await left(page).innerText());
    const asked = await page.locator('.drill__asked').innerHTML();
    const answer = known.get(asked);
    await (answer ? answers.getByText(answer, { exact: true }) : answers.first()).click();
    if (await button(page, 'Continue').isVisible()) {
      known.set(asked, await page.locator('[data-right]').innerText());
      await button(page, 'Continue').click();
    } else if (count === 1) {
      await expect(left(page)).toHaveCount(0);
      return;
    } else {
      await expect(left(page)).toHaveText(`${count - 1} left`);
    }
  }
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const drill of SETS) {
  test(`in a round of ${drill.set}, the arrow and Back go to its guide, then to the road`, async ({ page }) => {
    await open(page, drill);
    await start(page);
    await button(page, 'Back').click();
    await guide(page, drill.set);
    expect(path(page)).toBe(drill.path);
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();

    await button(page, drill.opener).click();
    await choose(page, drill.set);
    await start(page);
    await page.goBack();
    await guide(page, drill.set);
    await page.goBack();
    await expect(road(page)).toBeVisible();
  });

  test(`${drill.path} opened directly: the arrow goes to the guide, then the road, not out`, async ({ page }) => {
    await page.goto('about:blank');
    await page.goto(drill.path);
    await start(page);
    await button(page, 'Back').click();
    await guide(page, drill.set);
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
    expect(path(page)).toBe('/');
  });

  test(`Reload and Forward around a round of ${drill.set} lead to a working screen`, async ({ page }) => {
    await open(page, drill);
    await start(page);
    await page.reload();
    const { set } = drill;
    await guide(page, set);
    await start(page);
    await button(page, 'Back').click();
    await guide(page, set);

    // Forward, to the round that was left.
    await page.goForward();
    await guide(page, set);
    await start(page);
    await page.goBack();
    await guide(page, set);
    await page.goBack();
    await expect(road(page)).toBeVisible();

    // Forward twice, from the road.
    await page.goForward();
    await expect(chosen(page)).toBeVisible();
    await page.goForward();
    await expect(chosen(page)).toBeVisible();
    await expect(left(page)).toHaveCount(0);
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
  });
}

for (const drill of SETS.slice(0, 2)) {
  test(`after finished rounds of ${drill.set}, one step back from the guide is the road`, async ({ page }) => {
    await open(page, drill);
    await start(page);
    await finish(page);
    await guide(page, drill.set);
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();

    await button(page, drill.opener).click();
    await choose(page, drill.set);
    await start(page);
    await finish(page);
    await start(page, 'Again');
    await finish(page);
    await start(page, 'Again');
    // Leaving the third half way.
    await button(page, 'Back').click();
    await guide(page, drill.set);
    await start(page);
    await finish(page);
    // The round that was finished is not there to go forward to.
    await page.goForward();
    await guide(page, drill.set);
    await expect(button(page, 'Again')).toBeVisible();
    await page.goBack();
    await expect(road(page)).toBeVisible();
  });
}

test('a change of set between rounds keeps one step back to the road', async ({ page }) => {
  await open(page, SETS[1]!);
  await start(page);
  await finish(page);
  await button(page, 'Hands').click();
  await start(page);
  await button(page, 'Back').click();
  await guide(page, 'Hands');
  await button(page, 'Points').click();
  // Forward, to the entry of the Hands round: the set chosen since stays.
  await page.goForward();
  await guide(page, 'Points');
  expect(path(page)).toBe('/fu/points');
  await page.goBack();
  await expect(road(page)).toBeVisible();
});

test('the guide is at its top after a round, however far it was scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, SETS[1]!);
  const top = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await start(page);
  await button(page, 'Back').click();
  await guide(page, 'Pieces');
  await expect.poll(top).toBe(0);
});

test('a double press on the arrow stays in the app', async ({ page }) => {
  // From a round: the guide, or the road if the second press reached the guide's arrow.
  const inApp = async () => {
    await expect(button(page, 'Levels').or(road(page))).toBeVisible();
    expect(new URL(page.url()).protocol).toBe('http:');
  };
  await open(page, SETS[1]!);
  await start(page);
  await button(page, 'Back').dblclick();
  await inApp();

  await page.goto('about:blank');
  await page.goto('/fu');
  await start(page);
  await button(page, 'Back').dblclick();
  await inApp();

  // Two presses before the browser has gone anywhere.
  await page.goto('about:blank');
  await page.goto('/fu');
  await start(page);
  await button(page, 'Back').evaluate((arrow: HTMLElement) => {
    arrow.click();
    arrow.click();
  });
  await guide(page, 'Pieces');
});

test('the arrow works by keyboard, and by touch where there is a screen for it', async ({ page, hasTouch }) => {
  await open(page, SETS[1]!);
  await button(page, 'Start').press('Enter');
  await button(page, 'Back').press('Enter');
  await guide(page, 'Pieces');
  await expect(page.getByRole('heading', { name: 'Fu', level: 1 })).toBeFocused();
  await button(page, 'Levels').press('Space');
  await expect(button(page, 'Fu')).toBeFocused();

  if (!hasTouch) return;
  await button(page, 'Fu').tap();
  await button(page, 'Start').tap();
  await button(page, 'Back').tap();
  await guide(page, 'Pieces');
  await button(page, 'Levels').tap();
  await expect(road(page)).toBeVisible();
});
