/** The Family chapter: furiten, the closed Kan and the yaku Family adds. */
import { expect, test, type Locator, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const PATHS = ['/family', '/family/yaku'];
const down = { name: 'face-down tile' } as const;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

const diagram = (page: Page) => page.locator('.call-diagram');
const answer = (page: Page) => page.locator('.furiten-answer');
const yours = (page: Page) => diagram(page).getByRole('group', { name: 'Your hand', exact: true }).getByRole('button');
/** What they hold, and an example of what they might. */
const across = (page: Page) => diagram(page).getByRole('group', { name: "Across's hand", exact: true });
const possible = (page: Page) => diagram(page).getByRole('group', { name: 'A hand Across might have', exact: true });
const FIVE = '(5) uu-pin';
const NINE = '(9) kyuu-pin';

test('furiten: it opens on the first step with nothing asked, and does so again', async ({ page }) => {
  const atStart = async () => {
    await expect(diagram(page).locator('[aria-pressed]')).toHaveCount(0);
    await expect(possible(page).getByRole('img')).toHaveCount(0);
    await expect(across(page).getByRole('img', down)).toHaveCount(13);
    await expect(answer(page)).toHaveText('Across has discarded a 9 of dots. Press a tile in your hand.');
    await expect(diagram(page).getByRole('listitem').filter({ visible: true })).toHaveCount(1);
    await expect(button(page, 'Next')).toBeVisible();
    await expect(button(page, 'Replay')).toHaveCount(0);
  };
  await page.goto('/family');
  await atStart();
  await button(page, 'Next').click();
  await expect(diagram(page).getByRole('listitem').filter({ visible: true })).toHaveCount(2);
  await button(page, NINE).click();
  await button(page, 'Levels').click();
  await button(page, 'Playing Family').click();
  await atStart();
});

test('furiten: every tile can be asked about at every step, and nothing moves', async ({ page, hasTouch }) => {
  await page.goto('/family');
  const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
  const places = () =>
    diagram(page).evaluate((root) =>
      [root, ...root.querySelectorAll('.call-table, .call-table__corner, .call-table__hand .piece, .call-diagram__steps')].map(
        (part) => {
          // Against the diagram, as a press may scroll the page.
          const { top, left, height } = part.getBoundingClientRect();
          return [Math.round(top - root.getBoundingClientRect().top), Math.round(left), Math.round(height)].join();
        },
      ),
    );
  const still = await places();

  const safe: Record<string, string>[] = [
    { [NINE]: 'Safe for the whole hand.' },
    { [NINE]: 'Safe for the whole hand.', [FIVE]: 'Safe until Across draws.' },
    { [NINE]: 'Safe for the whole hand.' },
    { [NINE]: 'Safe for the whole hand.', [FIVE]: 'Safe for the rest of the hand.' },
  ];
  await expect(yours(page)).toHaveCount(13);
  for (const [step, answers] of safe.entries()) {
    await expect(across(page).getByRole('img', down)).toHaveCount(13);
    await expect(possible(page).getByRole('img')).toHaveCount(0);
    await expect(diagram(page).locator('.call-table__hand [aria-pressed]')).toHaveCount(0);
    await expect(answer(page)).toContainText('Press a tile in your hand.');
    expect(await places(), `step ${step}`).toEqual(still);
    const discards = await diagram(page).locator('.call-table__discards .tile').count();
    for (const tile of await yours(page).all()) {
      await press(tile);
      const name = (await tile.getAttribute('aria-label'))!;
      await expect(tile).toHaveAttribute('aria-pressed', 'true');
      await expect(possible(page).getByRole('img')).toHaveCount(13);
      await expect(possible(page).getByRole('img', down)).toHaveCount(0);
      // An example only: what they really hold is never seen.
      await expect(across(page).getByRole('img', down)).toHaveCount(13);
      await expect(answer(page)).toContainText('If they had this hand');
      await expect(answer(page)).toContainText(answers[name] ?? 'Not safe.');
      await expect(answer(page)).toContainText(answers[name] ? 'they would be in furiten' : 'they could call ron with');
      await expect(answer(page).getByRole('img', { name }).first()).toBeVisible();
      // Only asked about: it stays in the hand and the hand does not go on.
      await expect(yours(page)).toHaveCount(13);
      await expect(diagram(page).locator('.call-table__discards .tile')).toHaveCount(discards);
      expect(await places(), `step ${step}, ${name}`).toEqual(still);
    }
    if (step < safe.length - 1) await press(button(page, 'Next'));
  }
});

test('furiten: the tile let go is pointed out among the discards', async ({ page }) => {
  await page.goto('/family');
  const marked = (name: string) =>
    diagram(page).getByRole('group', { name, exact: true }).locator('.call-table__discards .tile--selected');
  for (let step = 1; step < 4; step++) await button(page, 'Next').click();
  await diagram(page).getByRole('button', { name: FIVE }).click();
  await expect(marked('Left')).toHaveAccessibleName(FIVE);
  await diagram(page).getByRole('button', { name: NINE }).click();
  await expect(marked('Across')).toHaveAccessibleName(NINE);
  await expect(marked('Left')).toHaveCount(0);
});

test("furiten: with motion a discard leaves Across's hand, which never turns over", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/family');
  // Held as they set out.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      animation.pause();
      return animation;
    };
  });
  await button(page, 'Next').click();
  const from = (await across(page).locator('.tile__box').last().boundingBox())!;
  await button(page, 'Next').click();
  const newest = diagram(page).locator('.call-table__discards .tile--newest .tile__box');
  const start = (await newest.boundingBox())!;
  expect(start.x + start.width / 2).toBeCloseTo(from.x + from.width / 2, 0);
  expect(start.y + start.height / 2).toBeCloseTo(from.y + from.height / 2, 0);

  await diagram(page).getByRole('button', { name: NINE }).click();
  await expect(possible(page).getByRole('img')).toHaveCount(13);
  const moving = await diagram(page)
    .locator('.across-hand .tile__body, .possible-hand .tile__body')
    .evaluateAll((all) => all.filter((body) => body.getAnimations({ subtree: true }).length > 0).length);
  expect(moving).toBe(0);
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}, each hand in one row`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next / })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      const right = await page
        .locator('.tile')
        .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
      expect(right, path).toBeLessThanOrEqual(width);
      const rows = await page
        .locator('.hand-row')
        .evaluateAll((all) =>
          all.map((row) => new Set([...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().bottom)).size),
        );
      expect(rows.every((count) => count === 1), path).toBe(true);
    }
  });
}

test('by keyboard from the road to a first hand, asking about a tile on the way, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Family').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Family', level: 1 })).toBeFocused();
  // The furiten diagram can be worked on the way: a button, and the hand as one stop.
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(yours(page).first()).toBeFocused();
  for (let at = 0; at < 5; at++) await page.keyboard.press('ArrowRight');
  await expect(button(page, FIVE)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(answer(page)).toContainText('Not safe.');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(button(page, NINE)).toBeFocused();
  await expect(answer(page)).toContainText('Safe for the whole hand.');
  for (const [next, title] of [['Family yaku', 'Family yaku'], ['Hand builder: Family', null]] as const) {
    await page.keyboard.press('Tab');
    await expect(button(page, `Next ${next}`)).toBeFocused();
    await page.keyboard.press('Enter');
    if (title) await expect(page.getByRole('heading', { name: title, level: 1 })).toBeFocused();
  }
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Family yaku').tap();
  await button(page, 'Next Hand builder: Family').tap();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
