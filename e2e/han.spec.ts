/** "Counting han": an order to look through a hand in, and the limits. */
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('./scoring/han');
});

test('teaches the order to look in, and says it is not the full list', async ({ page }) => {
  await expect(page.locator('main')).toContainText('Really Weird Tiles Smell Delicious');
  const checklist = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Yaku checklist' }) });
  await expect(checklist.locator('p')).toHaveText([
    'A helpful, though stupid, mnemonic to review the most common yaku:',
    'Really Weird Tiles Smell Delicious',
    'Riichi, Double Riichi, Ippatsu',
    'Win: Tsumo (Fully Concealed Hand), Under the Sea, Under the River, After a Kan, Robbing a Kan',
    'Tiles: All Simples, Valued Triplet (dragons, seat/prevalent wind), Half Flush, Full Flush, Half Outside Hand, Fully Outside Hand',
    'Shape: Pinfu, Pure Double Sequence, Mixed Triple Sequence, Pure Straight, All Triplets',
    'Dora, uradora, red fives',
    'This is an order to look in, not the full list of yaku.',
  ]);
  await expect(page.locator('main')).toContainText('This is an order to look in, not the full list of yaku.');
});

test('says to count on the fingers and stop at five', async ({ page }) => {
  await expect(page.locator('main')).toContainText(
    'Raise a finger for each han. Stop at 5: fu no longer matter, as the share is now fixed.',
  );
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the limits are a 1-2-3-2-1 pyramid at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const table = page.getByRole('table', { name: 'Limits' });
    await expect(table.getByRole('row')).toHaveText([
      /Han\s*Name\s*Share/,
      /^5\s*Mangan\s*2,000$/,
      /^6, 7\s*Haneman\s*3,000$/,
      /^8, 9, 10\s*Baiman\s*4,000$/,
      /^11, 12\s*Sanbaiman\s*6,000$/,
      /^13\+\s*Yakuman\s*8,000$/,
    ]);

    // A block for each han, each row centred on the same line.
    const rows = await table.locator('.limits__han').evaluateAll((all) =>
      all.map((row) => {
        const blocks = [...row.querySelectorAll('span:not(.visually-hidden)')].map((each) => each.getBoundingClientRect());
        return {
          count: blocks.length,
          tops: new Set(blocks.map((block) => block.top)).size,
          middle: Math.round((blocks[0]!.left + blocks.at(-1)!.right) / 2),
        };
      }),
    );
    expect(rows.map((row) => row.count)).toEqual([1, 2, 3, 2, 1]);
    for (const row of rows) expect(row).toMatchObject({ tops: 1, middle: rows[0]!.middle });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('leads on to Counting fu by keyboard, and reload keeps the place', async ({ page }) => {
  await page.goto('./scoring');
  await page.getByRole('button', { name: 'Next Counting han', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Counting han' })).toBeFocused();
  await page.reload();
  await expect(page).toHaveURL(/\/scoring\/han$/);
  await page.getByRole('button', { name: 'Next Counting fu', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Counting fu' })).toBeVisible();
});

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('opens from the road and leads on', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Counting han', exact: true }).tap();
    await page.getByRole('button', { name: 'Next Counting fu', exact: true }).tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Counting fu' })).toBeVisible();
  });
});
