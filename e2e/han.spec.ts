/** "Counting han": four-place scan order, worked example, and the limits. */
import { expect, test, type Page } from '@playwright/test';

const section = (page: Page, name: string) =>
  page.locator('main section').filter({ has: page.getByRole('heading', { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('./scoring/han');
});

test('teaches the four-place scan with han values, open-hand rules and replacements', async ({ page }) => {
  await expect(page.locator('main')).not.toContainText('Really Weird Tiles Smell Delicious');
  await expect(page.locator('main')).not.toContainText('Stop at 5');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Four-place scan', 'Worked scan', 'Limits']);

  const scan = section(page, 'Four-place scan');
  await expect(scan.locator('.han-scan__place > h3')).toHaveText([
    '1. How you won',
    '2. Your tiles',
    '3. Your shape',
    '4. Dora',
  ]);

  await expect(scan).toContainText('Fully Concealed Hand');
  await expect(scan).toContainText('Timing yaku');
  await expect(scan).toContainText('Robbing a Kan');
  await expect(scan).toContainText('Seven Pairs');
  await expect(scan).toContainText('Half Flush');
  await expect(scan).toContainText('3 han');
  await expect(scan).toContainText('2 open');
  await expect(scan).toContainText('Full Flush');
  await expect(scan).toContainText('6 han');
  await expect(scan).toContainText('5 open');
  await expect(scan).toContainText('replaces Half Flush');
  await expect(scan).toContainText('Dora are not yaku');
  await expect(scan).toContainText('Open hands: once you call chii, pon or an open kan, closed-only yaku do not apply');
  await expect(scan).toContainText('Replacements: stronger yaku replace weaker ones');
  await expect(scan).toContainText('This is an order to look in, not the full list of yaku.');
});

test('walks through a worked scan of an example hand with tiles', async ({ page }) => {
  const worked = section(page, 'Worked scan');
  const hand = worked.getByRole('group', { name: 'Example hand' });
  await expect(hand.locator('.tile')).toHaveCount(14);
  await expect(hand.locator('.tile--winning')).toHaveCount(1);

  await expect(worked.getByRole('list', { name: 'Worked scan steps' }).getByRole('listitem')).toHaveText([
    '1. How you won: Riichi (1) and Fully Concealed Hand (1)+2',
    '2. Your tiles: All Simples (all 2-8)+1',
    '3. Your shape: Pinfu (four sequences, worthless pair, two-sided wait)+1',
    '4. Dora: one 3 of dots, no uradora+1',
  ]);
  await expect(worked).toContainText('Total: 5 han (mangan, a share of 2,000), so skip fu.');
});

test('explains ignoring fu from 5 han and the 1-2-3-2-1 diamond shape', async ({ page }) => {
  const limits = section(page, 'Limits');
  await expect(limits).toContainText(
    'From 5 han, ignore fu: only the han count matters, and more han reaches higher limits.',
  );
  await expect(limits).toContainText(
    'The limits form a 1-2-3-2-1 diamond by how many han values each tier covers: 1 for mangan (5), 2 for haneman (6-7), 3 for baiman (8-10), 2 for sanbaiman (11-12), and 1 for yakuman (13+).',
  );
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the hand is in one row and the limits are a 1-2-3-2-1 diamond at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });

    const tops = await page
      .locator('.reveal .tile:not(.tile--winning)')
      .evaluateAll((all) => all.map((tile) => Math.round(tile.getBoundingClientRect().bottom)));
    expect(new Set(tops).size).toBe(1);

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
        const blocks = [...row.querySelectorAll('span:not(.visually-hidden)')].map((each) =>
          each.getBoundingClientRect(),
        );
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
