/** "Scoring a hand": one win taken from its yaku to what each player pays. */
import { expect, test, type Page } from '@playwright/test';

const section = (page: Page, name: string) =>
  page.locator('main section').filter({ has: page.getByRole('heading', { name, exact: true }) });

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('./scoring');
});

test('says it is optional, and works one hand through to who pays what', async ({ page }) => {
  await expect(page.locator('main')).toContainText('A phone app can score a hand for you at the table, so learning this is optional.');

  const hand = page.getByRole('group', { name: 'Example hand' });
  await expect(hand.locator('.tile')).toHaveCount(14);
  await expect(hand.locator('.tile--winning')).toHaveCount(1);

  await expect(page.getByRole('table', { name: 'Yaku' }).getByRole('row')).toHaveText([
    /Fully Concealed Hand\s*1 han/,
    /Dragon Triplet\s*1 han/,
    /Total\s*2 han/,
  ]);
  await expect(page.getByRole('table', { name: 'Fu' }).getByRole('row')).toHaveText([
    /Base\s*20 fu/,
    /Self-draw\s*2 fu/,
    /Concealed triplet of Red dragons\s*8 fu/,
    /Seat wind pair\s*2 fu/,
    /Closed wait\s*2 fu/,
    /34, rounded up\s*40 fu/,
  ]);
  await expect(section(page, '2. Fu')).toContainText('From 5 han, ignore the fu');
  await expect(page.getByRole('list', { name: 'From fu and han to points' }).getByRole('listitem')).toHaveText([
    '40 fu doubled 4 times: 640',
    '4 times that: 2,560, rounded up to 2,600',
  ]);

  const pays = section(page, '4. Who pays');
  await expect(pays.getByRole('group', { name: 'East' })).toContainText('2 shares−1,300');
  await expect(pays.getByRole('group', { name: 'West' })).toContainText('−700');
  await expect(pays.getByRole('group', { name: 'North' })).toContainText('−700');
  await expect(pays.getByRole('group', { name: 'You' })).toContainText('Share: 640');
  await expect(pays.getByRole('group', { name: 'You' })).toContainText('+2,700');
  await expect(pays).toContainText('One share is the 640 from step 3.');
  await expect(pays).toContainText('East pays 1,300 and the others 700 each. That is 2,700');
});

test('each step after the han names the later stops that teach it', async ({ page }) => {
  await expect(section(page, '2. Fu')).toContainText('Counting fu teaches this. Fu drill: pieces and Fu drill: hands practise it.');
  await expect(section(page, '3. What it is worth')).toContainText('From fu to points teaches this. Points drill practises it.');
  await expect(section(page, '4. Who pays')).toContainText('From fu to points teaches this too, and Points drill practises it.');
});

test('leads on to Counting fu', async ({ page }) => {
  await page.getByRole('button', { name: 'Next Counting fu', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Counting fu' })).toBeVisible();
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
