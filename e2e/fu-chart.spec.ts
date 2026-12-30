/** The flowchart of Counting fu, before the fu drills, and what its steps explain. */
import { expect, test, type Page } from '@playwright/test';

const STEPS = ['Win', 'Wait', 'Pair', 'Triplets and Kans, each'];
/** A phone, a short one, one on its side three ways, and a desktop. */
const SIZES = [
  [360, 740],
  [360, 640],
  [640, 360],
  [667, 375],
  [844, 390],
  [1280, 720],
] as const;

const step = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const explanation = (page: Page) => page.locator('.fu-explanation');
const says = (page: Page, text: string) => expect(explanation(page)).toContainText(text);
const closed = (page: Page) => expect(explanation(page)).toHaveCount(0);

/** The middle of a step, brought into view. */
async function middle(page: Page, name: string) {
  const whole = page.locator('.fu-step').filter({ has: step(page, name) });
  await whole.scrollIntoViewIfNeeded();
  const box = (await whole.boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('both addresses of Counting fu have the chart, which has every amount and the rule for triplets with nothing open', async ({ page }) => {
  for (const path of ['./fu', './fu/hands']) {
    await page.goto(path);
    await closed(page);
    const chart = page.locator('.fu-chart');
    for (const text of [
      'Seven Pairs?',
      '25 fu',
      'Tsumo 1',
      'Ron 0',
      'Closed, edge or pair 1',
      'Two-sided or two-pair 0',
      'Dragon, seat or round wind 1',
      'Both seat and round wind 2',
      'Anything else 0',
      'Start at 1',
      'Closed, not by Ron?',
      '1, 9 or honour?',
      '×2',
      'Kan?',
      '×4',
      'Pinfu tsumo?',
      '20 fu',
      'Open Ron, no fingers?',
      '30 fu',
      'Closed Ron',
      'from 30',
      'from 20',
      '+10 for every hand you start counting on',
      '1 to 5 fingers +10',
      '6 to 10 fingers +20',
    ]) {
      await expect(chart.getByText(text, { exact: true }).first()).toBeVisible();
    }
    // Each step that opens is marked, and no other.
    await expect(chart.getByRole('button')).toHaveText(STEPS);
    await expect(chart.locator('.fu-why')).toHaveCount(STEPS.length);
  }
});

test('nothing asks the players to agree on the pair of both winds', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.getByRole('heading', { name: 'At the table' })).toBeVisible();
  await expect(page.locator('.fu-guide')).not.toContainText(/agree|some players/i);
});

test('Pinfu is the checklist, and gives the order to look in', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-checklist tr')).toHaveText([
    'Pinfu needsIf broken, look for',
    'A two-sided waitA closed, edge or pair wait',
    'A worthless pairA valued pair',
    'All sequencesTriplets and Kans',
  ]);
  await expect(page.getByText("Why Won't Pinfu Trigger?")).toBeVisible();
  await expect(page.getByText('Win, Wait, Pair, Triplets.')).toBeVisible();
});

test('the exceptions are listed, and a pon is shown sideways', async ({ page }) => {
  await page.goto('./fu');
  const exceptions = page.locator('section').filter({ has: page.getByRole('heading', { name: 'The exceptions' }) });
  await expect(exceptions.getByRole('listitem')).toHaveText([
    /^Pinfu tsumo: 20 fu/,
    /^Open Ron with no fingers: 30 fu/,
    /^Seven Pairs: always 25/,
    /completed by Ron counts as open/,
  ]);
  await step(page, 'Triplets and Kans, each').click();
  await says(page, 'Pon or Ron made it');
  await expect(explanation(page).locator('.called-group .tile--sideways')).toHaveCount(1);
});

test('the example counts its hand in the order of the chart', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-example > li')).toHaveText([
    'Win: tsumo1',
    'Wait: on the pair1',
    'Pair: 5s, worth nothing0',
    'Triplets: closed dragons, 1 → 2 → 44',
    '6 fingers start a second hand: 20 + 20 = 40 fu',
  ]);
  await expect(page.locator('.fu-guide .groups .tile')).toHaveCount(14);
  const up = await page.locator('.fu-example li').evaluateAll((all) =>
    all.map((row) => row.querySelectorAll('[data-up]').length),
  );
  expect(up).toEqual([1, 1, 0, 4, 0]);
});

test('by mouse: a step explains itself while pointed at, and stays open once clicked', async ({ page }) => {
  await page.goto('./fu');
  await page.mouse.move(...(await middle(page, 'Pair')));
  await says(page, 'would have made a yaku');
  // Up to the step before.
  await page.mouse.move(...(await middle(page, 'Wait')), { steps: 5 });
  await says(page, 'Only one kind of tile fits there');
  await expect(explanation(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await closed(page);
  const [x, y] = await middle(page, 'Wait');
  await page.mouse.move(x + 3, y);
  await closed(page);
  await page.mouse.move(2, 2);
  await page.mouse.move(x, y);
  await says(page, 'Only one kind of tile fits there');
  await page.mouse.move(2, 2);
  await closed(page);

  await page.mouse.click(x, y);
  await page.mouse.move(2, 2);
  await says(page, 'Only one kind of tile fits there');
  await page.mouse.click(2, 200);
  await closed(page);
});

test('quick movement over every step leaves only the last open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1300 });
  await page.goto('./fu');
  for (const name of [...STEPS, ...STEPS.toReversed()]) await page.mouse.move(...(await middle(page, name)));
  await says(page, 'found the winning tile yourself');
  await expect(explanation(page)).toHaveCount(1);
});

test('by keyboard: focus opens a step, Escape closes it and keeps the place', async ({ page }) => {
  await page.goto('./fu');
  await step(page, 'Win').press('Shift+Tab');
  await closed(page);
  for (const name of STEPS) {
    await page.keyboard.press('Tab');
    await expect(step(page, name)).toBeFocused();
    await expect(step(page, name)).toHaveAttribute('aria-expanded', 'true');
    await expect(explanation(page)).toHaveCount(1);
  }
  await says(page, '4 tiles, 4 times');
  await page.keyboard.press('Escape');
  await closed(page);
  await expect(step(page, 'Triplets and Kans, each')).toBeFocused();
  await page.keyboard.press('Enter');
  await says(page, '4 tiles, 4 times');
  await page.keyboard.press('Space');
  await closed(page);
  await page.keyboard.press('Shift+Tab');
  await says(page, 'would have made a yaku');
});

test('a mouse at rest does not take over from the keyboard as the page scrolls under it', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('./fu');
  await page.mouse.move(200, 200);
  await step(page, 'Win').press('Shift+Tab');
  for (const name of STEPS) {
    await page.keyboard.press('Tab');
    // Long enough for the browser to tell the page what is now under the mouse.
    await page.waitForTimeout(150);
    await expect(step(page, name)).toHaveAttribute('aria-expanded', 'true');
  }
});

test.describe('by touch', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });

  test('a tap opens a step, and a second tap or one elsewhere closes it', async ({ page }) => {
    await page.goto('./fu');
    const tap = async (name: string) => page.touchscreen.tap(...(await middle(page, name)));
    await tap('Wait');
    await says(page, 'Only one kind of tile');
    await tap('Wait');
    await closed(page);
    await tap('Wait');
    await says(page, 'Only one kind of tile');
    // On the explanation itself it stays.
    await explanation(page).tap();
    await says(page, 'Only one kind of tile');
    await page.getByText('Pinfu tsumo?').tap();
    await closed(page);
    // From one step straight to another.
    await tap('Win');
    await says(page, 'found the winning tile yourself');
    await tap('Triplets and Kans, each');
    await says(page, '4 tiles, 4 times');
    await expect(explanation(page)).toHaveCount(1);
  });

  // The page's errors fail the test: the step's scrolling away closes the explanation just before the tap.
  test('a tap right after the open step has scrolled away', async ({ page }) => {
    await page.goto('./fu');
    for (let again = 0; again < 5; again++) {
      await step(page, 'Wait').tap();
      await says(page, 'Only one kind of tile');
      await page.getByRole('button', { name: 'Next Fu drill: pieces' }).tap();
      await expect(page.getByRole('status')).toHaveText('20 left');
      await page.goto('./fu');
    }
  });
});

for (const [width, height] of SIZES) {
  test(`an explanation covers neither its step nor an edge, and moves nothing, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./fu');
    const layout = () =>
      page.locator('.fu-guide *').evaluateAll((all) =>
        all
          .filter((element) => !element.closest('.fu-explanation'))
          .map((element) => {
            const { left, top, width, height } = element.getBoundingClientRect();
            return [left, top + window.scrollY, width, height].map(Math.round).join();
          }),
      );
    const before = await layout();
    for (const name of STEPS) {
      for (const at of [0, 0.5, 1]) {
        // At the top, in the middle and at the bottom of what the bar leaves.
        await step(page, name).evaluate((button, at) => {
          const of = button.closest('.fu-step')!.getBoundingClientRect();
          const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
          window.scrollBy(0, of.top - top - (window.innerHeight - 8 - top - of.height) * at);
        }, at);
        await step(page, name).evaluate((button: HTMLElement) => button.click());
        const faults = await step(page, name).evaluate((button) => {
          const of = button.closest('.fu-step')!.getBoundingClientRect();
          const box = document.querySelector('.fu-explanation')!;
          const { left, right, top, bottom } = box.getBoundingClientRect();
          return {
            onStep: left < of.right && of.left < right && top < of.bottom && of.top < bottom,
            offScreen: left < 0 || right > document.documentElement.clientWidth || bottom > window.innerHeight,
            underBar: top < document.querySelector('.topbar')!.getBoundingClientRect().bottom,
            cutOff: box.scrollHeight > box.clientHeight,
            scrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          };
        });
        expect(faults, `${name} at ${at}`).toEqual({
          onStep: false,
          offScreen: false,
          underBar: false,
          cutOff: false,
          scrolls: false,
        });
        expect(await layout(), name).toEqual(before);
        await page.keyboard.press('Escape');
        await closed(page);
      }
    }
  });
}

test('while the page scrolls, an open explanation keeps clear of the bar, and closes with its step gone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./fu');
  await step(page, 'Pair').click();
  const bar = (await page.locator('.topbar').boundingBox())!;
  for (let scrolled = 0; scrolled < 20 && (await explanation(page).count()) > 0; scrolled++) {
    const box = (await explanation(page).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(box.y + box.height).toBeLessThanOrEqual(740);
    await page.evaluate(
      () =>
        new Promise((done) => {
          window.scrollBy(0, 60);
          requestAnimationFrame(() => requestAnimationFrame(done));
        }),
    );
  }
  await closed(page);
});
