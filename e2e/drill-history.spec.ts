/**
 * What the arrow and the browser's Back do around a drill. A drill is a stop, and adds nothing to
 * the history.
 */
import { expect, test, type Page } from '@playwright/test';
import { answerDrill, answerTyped } from './answerDrill';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const left = (page: Page) => page.getByRole('status');
const path = (page: Page) => new URL(page.url()).pathname;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

const heading = (page: Page, name: string) => page.getByRole('heading', { name });
const entries = (page: Page) => page.evaluate(() => window.history.length);
const firstQuestion = async (page: Page, count: number) => {
  await expect(heading(page, 'Which tile is this?')).toBeFocused();
  await expect(left(page)).toHaveText(`${count} left`);
};

const FU_DRILLS = [
  { stop: 'Fu drill: pieces', path: '/fu/pieces/drill', guide: 'Counting fu', count: 20, answer: answerDrill, asks: 'How much fu?', outcome: 'All 20 pieces counted', next: 'Fu drill: hands' },
  { stop: 'Fu drill: hands', path: '/fu/hands/drill', guide: null, count: 10, answer: answerTyped, asks: null, outcome: 'All 10 hands counted', next: 'From fu to points' },
  { stop: 'Points drill', path: '/fu/points/drill', guide: 'From fu to points', count: 10, answer: answerTyped, asks: null, outcome: 'All 10 hands scored', next: null },
] as const;

for (const drill of FU_DRILLS) {
  const first = async (page: Page) => {
    await expect(left(page)).toHaveText(`${drill.count} left`);
    if (drill.asks) await expect(heading(page, drill.asks)).toBeFocused();
    else await expect(page.getByRole('textbox').first()).toBeFocused();
  };
  /** The short screen, with the way on where there is one. */
  const done = async (page: Page) => {
    await expect(heading(page, drill.outcome)).toBeFocused();
    await expect(page.getByRole('button', { name: /^Next / })).toHaveCount(drill.next ? 1 : 0);
    if (drill.next) await expect(button(page, `Next ${drill.next}`)).toBeVisible();
  };

  test(`${drill.stop} from the road: finishing and Again add no steps, and one Back is the road`, async ({ page }) => {
    await page.goto('about:blank');
    await page.goto('./');
    for (const back of [() => button(page, 'Levels').click(), () => page.goBack()]) {
      await button(page, drill.stop).click();
      await first(page);
      expect(path(page)).toBe(drill.path);
      const before = await entries(page);
      await drill.answer(page);
      await done(page);
      await button(page, 'Again').click();
      await first(page);
      expect(await entries(page)).toBe(before);
      // Half way through a round.
      await back();
      await expect(button(page, drill.stop)).toBeFocused();
      expect(path(page)).toBe('/');
    }
    await button(page, drill.stop).click();
    await drill.answer(page);
    await page.goBack();
    await expect(road(page)).toBeVisible();
    // Forward starts a round.
    await page.goForward();
    await first(page);
  });

  test(`${drill.path} opened by its address starts a round, as a reload does, and leads to the road`, async ({ page }) => {
    await page.goto('about:blank');
    await page.goto(drill.path);
    await first(page);
    await drill.answer(page);
    await done(page);
    await page.reload();
    await first(page);
    await button(page, 'Levels').click();
    await expect(road(page)).toBeVisible();
    expect(path(page)).toBe('/');
  });

  if (drill.guide) {
    test(`${drill.stop} reached from its guide: one Back is the road`, async ({ page }) => {
      await page.goto('./');
      await button(page, drill.guide).click();
      await button(page, `Next ${drill.stop}`).click();
      await first(page);
      await drill.answer(page);
      await page.goBack();
      await expect(button(page, drill.stop)).toBeFocused();
      expect(path(page)).toBe('/');
    });
  }
}

test('a drill leads on to the next stop by keyboard, and by touch where there is a screen for it', async ({ page, hasTouch }) => {
  await page.goto('/fu/pieces/drill');
  await answerDrill(page);
  await button(page, 'Next Fu drill: hands').press('Enter');
  await expect(left(page)).toHaveText('10 left');
  await button(page, 'Levels').press('Enter');
  await expect(button(page, 'Fu drill: hands')).toBeFocused();
  if (!hasTouch) return;
  await button(page, 'Fu drill: pieces').tap();
  await expect(left(page)).toHaveText('20 left');
  await button(page, 'Levels').tap();
  await expect(road(page)).toBeVisible();
});

test('a memory drill from the road: finishing and repeating add no steps, and one Back is the road', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('./');
  for (const back of [() => button(page, 'Levels').click(), () => page.goBack()]) {
    await button(page, 'Memory drill: dragons').click();
    await firstQuestion(page, 3);
    const before = await entries(page);
    for (let round = 0; round < 3; round++) {
      await answerDrill(page);
      await expect(heading(page, 'All 3 named')).toBeFocused();
      await button(page, 'Again').click();
      await firstQuestion(page, 3);
    }
    await answerDrill(page);
    expect(await entries(page)).toBe(before);
    await back();
    await expect(button(page, 'Memory drill: dragons')).toBeFocused();
    expect(path(page)).toBe('/');
  }
});

test('a memory drill reached from its guide: one Back is the road', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Tiles: winds').click();
  await button(page, 'Next Memory drill: winds').click();
  await firstQuestion(page, 4);
  expect(path(page)).toBe('/tiles/winds/drill');
  await answerDrill(page);
  await page.goBack();
  await expect(button(page, 'Memory drill: winds')).toBeFocused();
  // Forward starts a round.
  await page.goForward();
  await firstQuestion(page, 4);
});

test('a memory drill opened by its address starts a round, as a reload does, and leads to the road', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto('/tiles/drill');
  await firstQuestion(page, 9);
  await answerDrill(page);
  await page.reload();
  await firstQuestion(page, 9);
  await answerDrill(page);
  await button(page, 'Next Playing Baby').click();
  await expect(heading(page, 'Playing Baby')).toBeFocused();
  await button(page, 'Levels').click();
  await expect(road(page)).toBeVisible();
  expect(path(page)).toBe('/');
});

test('a double press on the last answer stays on the screen that says all are named', async ({ page }) => {
  await page.goto('/tiles/dragons/drill');
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  const art = () => page.locator('.drill__asked img').getAttribute('src');
  const known = new Map<string, string>();
  for (let count = 3; count > 1; ) {
    await expect(left(page)).toHaveText(`${count} left`);
    const asked = (await art())!;
    const answer = known.get(asked);
    await (answer ? answers.getByText(answer, { exact: true }) : answers.first()).click();
    if (await button(page, 'Continue').isVisible()) {
      known.set(asked, await page.locator('[data-right]').innerText());
      await button(page, 'Continue').click();
    } else count--;
  }
  // The last tile is one not yet missed, or one whose name is known.
  const asked = (await art())!;
  const names: Record<string, string> = { Haku: 'White', Hatsu: 'Green', Chun: 'Red' };
  const last = known.get(asked) ?? names[/(Haku|Hatsu|Chun)/.exec(asked)![1]!]!;
  const place = (await answers.getByText(last, { exact: true }).boundingBox())!;
  const x = place.x + place.width / 2;
  const y = place.y + place.height / 2;
  // The way on, put where the answer was.
  await page.addStyleTag({
    content: `.drill--done .next-stop { position: fixed; left: ${place.x}px; top: ${place.y}px; width: ${place.width}px; }`,
  });
  await page.mouse.dblclick(x, y);
  await expect(heading(page, 'All 3 named')).toBeVisible();
  expect(path(page)).toBe('/tiles/dragons/drill');
});
