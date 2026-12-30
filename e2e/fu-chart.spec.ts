/** The flowchart of Counting fu, before the fu drills. */
import { expect, test } from '@playwright/test';

/** A phone, a short one, one on its side, and a desktop. */
const SIZES = [
  [360, 740],
  [640, 360],
  [844, 390],
  [1280, 720],
] as const;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('Pinfu is the checklist, and gives the scan order', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-checklist tr')).toHaveText([
    'Pinfu needsIf broken, look for',
    'All sequencesTriplets and kans',
    'A worthless pairA valued pair',
    'A two-sided waitA closed, edge or pair wait',
  ]);
  await expect(page.getByText('Why Won’t Pinfu Trigger?')).toBeVisible();
  await expect(page.locator('.fu-order li')).toHaveText(['Win', 'Wait', 'Pair', 'Triplets']);
});

test('both addresses have the chart, in the scan order, with every amount', async ({ page }) => {
  for (const path of ['./fu', './fu/hands']) {
    await page.goto(path);
    await expect(page.locator('.fu-chart h3')).toHaveText([
      'Win',
      'Wait',
      'Pair',
      'Triplets',
      'Round up to 10',
      'Add that to your starting point',
    ]);
    await expect(page.locator('.fu-ask')).toHaveText([
      /^Ron or pinfu tsumo\?yes\s*0$/,
      /^Non-pinfu tsumo\?yes\s*1$/,
      /^Two-sided or two-pair wait\?yes\s*0$/,
      /^Closed, edge or single pair wait\?yes\s*1$/,
      /^Wind that is both seat and prevalent\?yes\s*2$/,
      /^Dragon, seat wind or prevalent wind\?yes\s*1$/,
      /^Closed\?yesdouble ×2$/,
      /^Terminals or honours\?yesdouble ×2$/,
      /^Kan\?yesquadruple ×4$/,
    ]);
    await expect(page.locator('.fu-pair-of li')).toHaveText([
      '1–5 fingers +10',
      '6–10 fingers +20',
      'Closed ron 30',
      'Anything else 20',
    ]);
  }
});

test('the example is counted in the scan order', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-example > li')).toHaveText(['Win: 1', 'Wait: 1', 'Pair: 0', 'Triplets: 1 → 2 → 4']);
  await expect(page.getByText('That’s 6 fingers, so you’ve started a second hand: 20 + 20 = 40 fu.')).toBeVisible();
  await expect(page.locator('.fu-guide .groups .tile')).toHaveCount(14);
  const up = await page
    .locator('.fu-example li')
    .evaluateAll((all) => all.map((row) => row.querySelectorAll('[data-up]').length));
  expect(up).toEqual([1, 1, 0, 4]);
});

test('the exceptions are listed', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-exceptions li')).toHaveText([
    /^Seven Pairs is always 25\./,
    /^Pinfu tsumo: 20 fu/,
    /^Open ron with zero fingers: 30 fu/,
  ]);
  await expect(page.locator('.fu-chart')).toContainText('Triplet completed by ron counts as open, even in a closed hand.');
});

for (const [width, height] of SIZES) {
  test(`nothing in the chart is cut off or scrolls sideways at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./fu');
    const faults = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cutOff: [...document.querySelectorAll('.fu-chart :is(p, li)')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.textContent),
    }));
    expect(faults).toEqual({ sideways: false, cutOff: [] });
  });
}
