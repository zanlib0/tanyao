/** "Scoring a hand": three-step overview, then one win taken from its yaku to what each player pays. */
import { expect, test, type Page } from '@playwright/test';

const section = (page: Page, name: string) =>
  page.locator('main section').filter({ has: page.getByRole('heading', { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('./scoring');
});

test('opens with the three-step overview, then works one hand through all three steps', async ({ page }) => {
  await expect(page.locator('main')).toContainText(
    'A phone app can score a hand for you at the table, so learning this is optional.',
  );
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'The three steps',
    'The hand',
    '1. Count han',
    '2. Count fu',
    '3. Share and payments',
  ]);

  await expect(section(page, 'The three steps').locator('ol > li')).toHaveText([
    'Count han (yaku and dora): from 5 han, skip fu and use the limits table.',
    'Otherwise (1-4 han), count fu.',
    'Double fu and han into one share, then multiply by who pays.',
  ]);

  const hand = page.getByRole('group', { name: 'Example hand' });
  await expect(hand.locator('.tile')).toHaveCount(14);
  await expect(hand.locator('.tile--winning')).toHaveCount(1);

  await expect(page.getByRole('table', { name: 'Yaku' }).getByRole('row')).toHaveText([
    /Fully Concealed Hand\s*1 han/,
    /Dragon Triplet\s*1 han/,
    /Total\s*2 han/,
  ]);
  await expect(section(page, '1. Count han')).toContainText('Since 2 han is under 5, move on to fu.');

  const fuSection = section(page, '2. Count fu');
  await expect(fuSection).toContainText('WWPT order (win, wait, pair, triplets)');
  await expect(fuSection).toContainText('gap wait');
  await expect(fuSection).toContainText('tsumo');
  await expect(fuSection).not.toContainText('set totals instead');
  await expect(page.getByRole('table', { name: 'Fu' }).getByRole('row')).toHaveText([
    /Base\s*20 fu/,
    /Tsumo\s*2 fu/,
    /Concealed triplet of Red dragons\s*8 fu/,
    /Seat wind pair\s*2 fu/,
    /Gap wait\s*2 fu/,
    /34, rounded up\s*40 fu/,
  ]);

  const shareAndPay = section(page, '3. Share and payments');
  await expect(page.getByRole('list', { name: 'From fu to one share' }).getByRole('listitem')).toHaveText([
    'Start with the fu: 40',
    'Double twice for free: 80, 160',
    'Double once per han: 320, 640. This is one share',
  ]);
  await expect(shareAndPay.getByRole('group', { name: 'East' })).toContainText('2 shares−1,300');
  await expect(shareAndPay.getByRole('group', { name: 'West' })).toContainText('−700');
  await expect(shareAndPay.getByRole('group', { name: 'North' })).toContainText('−700');
  await expect(shareAndPay.getByRole('group', { name: 'You' })).toContainText('Share: 640');
  await expect(shareAndPay.getByRole('group', { name: 'You' })).toContainText('+2,700');
  await expect(page.getByRole('list', { name: 'From one share to payments' }).getByRole('listitem')).toHaveText([
    'Collect the shares:East pays 2 shares: 1,280Others pay 1 share each: 640',
    'Round up to the next 100:East pays 1,300Others pay 700 each',
  ]);
  await expect(shareAndPay).toContainText('By ron, the discarder pays all 4 shares: 2,560, rounded up to 2,600.');
});

test('leads on to Counting han', async ({ page }) => {
  await page.getByRole('button', { name: 'Next Counting han', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Counting han' })).toBeVisible();
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the hand is in one row and the title fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const tops = await page
      .locator('.reveal .tile:not(.tile--winning)')
      .evaluateAll((all) => all.map((tile) => Math.round(tile.getBoundingClientRect().bottom)));
    expect(new Set(tops).size).toBe(1);
    const title = page.getByRole('heading', { level: 1 });
    await expect(title.locator('span')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
