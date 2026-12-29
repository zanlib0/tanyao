import { expect, test } from '@playwright/test';

// The gallery's file is tiles.html, which the dev server would otherwise serve at /tiles.
test('under the dev server, /tiles is the guide and /tiles.html the gallery', async ({ page }) => {
  for (const path of ['tiles', 'tiles/']) {
    await page.goto(path);
    await expect(page).toHaveTitle('Tanyao');
    await expect(page.getByRole('button', { name: 'Next Memory drill: characters' })).toBeVisible();
  }
  await page.goto('tiles.html');
  await expect(page).toHaveTitle('Tanyao tiles (development only)');
});
