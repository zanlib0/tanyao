import { expect, test } from '@playwright/test';

test('the built site loads from the /tanyao/ sub-path', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Tanyao' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/tanyao/');
  // Styles arrived too, not just the script.
  await expect(page.locator('body')).toHaveCSS('padding-top', '24px');
  expect(problems).toEqual([]);
});
