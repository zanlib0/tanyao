import { expect, test } from '@playwright/test';

// The gallery's file is tiles.html, which the dev server would otherwise serve at /tiles.
test('under the dev server, /tiles is the drill and /tiles.html the gallery', async ({ page }) => {
  for (const path of ['tiles', 'tiles/']) {
    await page.goto(path);
    await expect(page).toHaveTitle('Tanyao');
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  }
  await page.goto('tiles.html');
  await expect(page).toHaveTitle('Tanyao tiles (development only)');
});
