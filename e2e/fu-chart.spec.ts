/** Counting fu guide: raw-fu WWPT throughline, tile illustrations, and interactive Triplet/Kan builder. */
import { expect, test, type Page } from '@playwright/test';

/** A phone, a short one, one on its side, and a desktop. */
const SIZES = [
  [360, 740],
  [640, 360],
  [844, 390],
  [1280, 720],
] as const;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('Pinfu is the checklist, and gives the WWPT scan order without fingers', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-checklist tr')).toHaveText([
    'Pinfu needsIf broken, look for',
    'All sequencesTriplets and kans',
    'A worthless pairA valued pair',
    'A two-sided waitA gap, edge or pair wait',
  ]);
  await expect(page.getByText("Why Won't Pinfu Trigger?")).toBeVisible();
  await expect(page.locator('.fu-order li')).toHaveText(['Win', 'Wait', 'Pair', 'Triplets']);
  await expect(page.locator('main')).not.toContainText(/finger|closed wait|\+2 fu that is rounded/i);
  await expect(page.locator('.fu-fingers')).toHaveCount(0);
});

test('both addresses have the raw-fu steps, tile illustrations, and 30-fu floor', async ({ page }) => {
  for (const path of ['./fu', './fu/hands']) {
    await page.goto(path);
    await expect(page.locator('.fu-chart h3')).toHaveText([
      'Shape check',
      'Win',
      'Wait',
      'Pair',
      'Triplets & Kans',
      'Round up to 10',
    ]);

    const chart = page.locator('.fu-chart');
    await expect(chart).toContainText('Seven Pairs');
    await expect(chart).toContainText('25 fu');
    await expect(chart).toContainText('20 fu');
    await expect(chart).toContainText('Closed ron+10');
    await expect(chart).toContainText('Tsumo');
    await expect(chart).toContainText('Open ron+0');
    await expect(chart).toContainText('Triplet completed by ron'.replace('Triplet', 'A triplet'));
    await expect(chart).toContainText('only Pinfu tsumo can be 20 fu. Every other standard hand is at least 30 fu.');
    await expect(chart).toContainText('Pinfu ron reaches 30 naturally (20 + 10 = 30).');

    // Wait step illustrates gap, edge, pair, two-sided and two-pair with real tiles.
    const waitStep = page.locator('.fu-chart > li').nth(2);
    await expect(waitStep.locator('.fu-tiles-list li')).toHaveCount(5);
    await expect(waitStep.locator('.fu-tiles-list strong')).toHaveText([
      'Gap',
      'Edge',
      'Pair',
      'Two-sided',
      'Two-pair',
    ]);
    await expect(waitStep.locator('.tile')).toHaveCount(16);

    // Pair step illustrates valued pairs and a non-valued pair with real tiles.
    const pairStep = page.locator('.fu-chart > li').nth(3);
    await expect(pairStep.locator('.fu-tiles-list li')).toHaveCount(4);
    await expect(pairStep.locator('.fu-tiles-list strong')).toHaveText([
      'Dragon',
      'Seat or prevalent wind',
      'Both seat and prevalent wind',
      'Any other pair',
    ]);
    await expect(pairStep.locator('.tile')).toHaveCount(8);
  }
});

test('the worked example is counted in raw fu following Win -> Wait -> Pair -> Triplets', async ({ page }) => {
  await page.goto('./fu');
  await expect(page.locator('.fu-example > li')).toHaveText([
    'Win: tsumo+2',
    'Wait: pair wait on 5+2',
    'Pair: not valued+0',
    'Triplets: closed White dragons (2 → 4 → 8)+8',
  ]);
  await expect(page.getByText('20 + 2 + 2 + 0 + 8 = 32, rounded up to 40 fu.')).toBeVisible();
  await expect(page.locator('.fu-guide .groups .tile')).toHaveCount(14);
});

test('interactive Triplet/Kan builder starts in default state and updates tiles and calculation live', async ({
  page,
}) => {
  await page.goto('./fu');
  const builder = page.locator('.triplet-builder');
  const total = builder.locator('.triplet-builder__total');
  const tiles = builder.locator('.triplet-builder__tiles');
  const steps = builder.locator('.triplet-builder__steps li');

  // Default state: Open, 2-8, Triplet -> 2 fu, 3 tiles with one sideways.
  await expect(button(page, 'Open')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, '2-8')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Triplet')).toHaveAttribute('aria-pressed', 'true');
  await expect(total).toHaveText('Open triplet of 5s: 2 fu');
  await expect(tiles.locator('.tile')).toHaveCount(3);
  await expect(tiles.locator('.tile--sideways')).toHaveCount(1);
  await expect(steps).toHaveText(['Start2= 2', 'Closedno2', '1, 9 or honourno2', 'Kanno2']);

  // Closed simple triplet: 2 × 2 = 4 fu, 3 upright tiles.
  await button(page, 'Closed').click();
  await expect(total).toHaveText('Concealed triplet of 5s: 2 × 2 = 4 fu');
  await expect(tiles.locator('.tile')).toHaveCount(3);
  await expect(tiles.locator('.tile--sideways')).toHaveCount(0);
  await expect(tiles.locator('.tile--back')).toHaveCount(0);

  // Closed terminal triplet: 2 × 2 × 2 = 8 fu.
  await button(page, '1, 9 or honour').click();
  await expect(total).toHaveText('Concealed triplet of 9s: 2 × 2 × 2 = 8 fu');

  // Closed terminal Kan: 2 × 2 × 2 × 4 = 32 fu, 4 tiles with middle two face down.
  await button(page, 'Kan').click();
  await expect(total).toHaveText('Closed Kan of 9s: 2 × 2 × 2 × 4 = 32 fu');
  await expect(tiles.locator('.tile')).toHaveCount(4);
  await expect(tiles.locator('.tile--back')).toHaveCount(2);
  await expect(steps).toHaveText(['Start2= 2', 'Closed×2= 4', '1, 9 or honour×2= 8', 'Kan×4= 32']);

  // Open terminal Kan: 2 × 2 × 4 = 16 fu, 4 face-up tiles with one sideways.
  await button(page, 'Open').click();
  await expect(total).toHaveText('Open Kan of 9s: 2 × 2 × 4 = 16 fu');
  await expect(tiles.locator('.tile')).toHaveCount(4);
  await expect(tiles.locator('.tile--back')).toHaveCount(0);
  await expect(tiles.locator('.tile--sideways')).toHaveCount(1);

  // Open simple Kan: 2 × 4 = 8 fu.
  await button(page, '2-8').click();
  await expect(total).toHaveText('Open Kan of 5s: 2 × 4 = 8 fu');
});

test('interactive Triplet/Kan builder works by keyboard and with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./fu');
  const total = page.locator('.triplet-builder__total');

  await button(page, 'Closed').focus();
  await page.keyboard.press('Enter');
  await expect(total).toHaveText('Concealed triplet of 5s: 2 × 2 = 4 fu');

  await button(page, 'Kan').focus();
  await page.keyboard.press('Space');
  await expect(total).toHaveText('Closed Kan of 5s: 2 × 2 × 4 = 16 fu');
});

test('in-game Reference FuGuide uses the same unified terminology and 30-fu floor', async ({ page }) => {
  await page.goto('./?level=riichi&seed=1');
  await button(page, 'Guide').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Tsumo2');
  await expect(dialog).toContainText('Gap, edge or single wait2');
  await expect(dialog).toContainText('Pinfu tsumo, in all20');
  await expect(dialog).toContainText('Pinfu ron, in all30');
  await expect(dialog).toContainText('Only Pinfu tsumo can be 20; every other standard hand is at least 30.');
  await expect(dialog).not.toContainText(/Closed wait|Closed, edge|Self-draw|Pinfu self-draw|Pinfu by Ron/);
});

for (const [width, height] of SIZES) {
  test(`nothing in the guide or builder is cut off or scrolls sideways at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./fu');
    const faults = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cutOff: [...document.querySelectorAll('.fu-chart :is(p, li), .triplet-builder :is(p, li)')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.textContent),
    }));
    expect(faults).toEqual({ sideways: false, cutOff: [] });
  });
}
