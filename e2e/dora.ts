import { expect, type Locator } from '@playwright/test';

/** The word "Dora" stands centred under the tile at `index` of the order within `scope`. */
export async function expectDoraUnder(scope: Locator, index: number) {
  const tile = (await scope.locator('.dora-order .tile').nth(index).boundingBox())!;
  const word = (await scope.locator('.dora-order').getByText('Dora', { exact: true }).boundingBox())!;
  expect(word.x + word.width / 2).toBeCloseTo(tile.x + tile.width / 2, 0);
  expect(word.y).toBeGreaterThan(tile.y + tile.height - 1);
}

/** The order within `scope` has nothing chosen, and so no arrow or "Dora". */
export async function expectNoIndicator(scope: Locator) {
  await expect(scope.locator('.dora-order')).toBeVisible();
  await expect(scope.locator('.dora-order [aria-pressed], .dora-order__arrow')).toHaveCount(0);
  await expect(scope.locator('.dora-order').getByText('Dora', { exact: true })).toHaveCount(0);
  await expect(scope.locator('.dora-order [aria-live]')).toHaveText('');
}
