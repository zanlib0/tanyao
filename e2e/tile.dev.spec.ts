import { expect, test, type Page } from '@playwright/test';
import { ALL_KINDS, tileName } from '../src/rules';

const states = (page: Page) => page.getByRole('region', { name: 'States' });
const presses = (page: Page) => page.getByLabel('Presses');

test.beforeEach(async ({ page }) => {
  await page.goto('tiles.html');
  await page.getByLabel('Names on hover').check();
});

test('all 34 faces load and are named', async ({ page }) => {
  const tiles = page.getByRole('region', { name: 'All tiles' });
  for (const kind of ALL_KINDS) {
    await expect(tiles.getByRole('img', { name: tileName(kind), exact: true })).toBeVisible();
  }
  const loaded = await tiles
    .locator('img')
    .evaluateAll((images) => images.filter((img) => (img as HTMLImageElement).naturalWidth > 0).length);
  expect(loaded).toBe(34);
});

test('the name shows on hover', async ({ page }) => {
  const tile = states(page).getByRole('button', { name: '(7) chii-man' });
  const name = tile.getByText('(7) chii-man');
  await expect(name).toBeHidden();
  await tile.hover();
  await expect(name).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(name).toBeHidden();
});

test('the name shows on keyboard focus, and Enter presses', async ({ page }) => {
  const tile = states(page).getByRole('button', { name: '(7) chii-man' });
  await page.getByRole('region', { name: 'All tiles' }).getByRole('img').last().focus();
  await page.keyboard.press('Tab');
  await expect(tile).toBeFocused();
  await expect(tile.getByText('(7) chii-man')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(presses(page)).toHaveText('1');
});

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('a long press shows the name and does not press; a tap presses', async ({ page }) => {
    const tile = states(page).getByRole('button', { name: '(7) chii-man' });
    const box = (await tile.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await expect(tile.getByText('(7) chii-man')).toBeVisible();
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(presses(page)).toHaveText('0');
    await expect(tile.getByText('(7) chii-man')).toBeHidden();

    await tile.tap();
    await expect(presses(page)).toHaveText('1');
  });
});

test('with "Names on hover" off, no name shows', async ({ page }) => {
  await page.getByLabel('Names on hover').uncheck();
  const tile = states(page).getByRole('button', { name: '(7) chii-man' });
  await tile.hover();
  await expect(tile.getByText('(7) chii-man')).toHaveCount(0);
});
