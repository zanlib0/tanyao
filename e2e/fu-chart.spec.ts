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
