/** The Baby chapter: the pages that are enough to play Baby with a real set. */
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** The han table: each range of han and one share. */
const HAN_ROWS = [
  'HanShare',
  '1300',
  '2500',
  '31,000',
  '4-52,000',
  '6-73,000',
  '8-104,000',
  '11-136,000',
  '14+8,000',
];
/** As far as a hand in Baby goes, under the heading. */
const BABY_ROWS = HAN_ROWS.slice(0, 4);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

const diagram = (page: Page) => page.locator('.pay-diagram');
const choice = (page: Page, name: string) => diagram(page).getByRole('button', { name, exact: true });
const seats = (page: Page) =>
  Promise.all(
    ['Left', 'Across', 'Right', 'You'].map((name) =>
      diagram(page).getByRole('group', { name, exact: true }).innerText().then((text) => text.split(/\s*\n\s*/).filter(Boolean)),
    ),
  );

test('an example Tsumo and its share are shown, nobody having paid, and so again', async ({ page }) => {
  const atStart = async () => {
    await expect(choice(page, '3')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice(page, 'Tsumo')).toHaveAttribute('aria-pressed', 'true');
    expect(await seats(page)).toEqual([['Left'], ['Across'], ['Right'], ['You win', 'Share: 1,000']]);
    await expect(choice(page, 'Replay')).toHaveCount(0);
  };
  await page.goto('/baby');
  await atStart();
  await choice(page, 'Next').click();
  await expect(diagram(page)).toContainText('+3,000');
  await button(page, 'Levels').click();
  await button(page, 'Playing Baby').click();
  await atStart();
});

for (const { han, by, share, total, pays } of [
  { han: '1', by: 'Tsumo', share: '300', total: '900', pays: ['1 share −300', '1 share −300', '1 share −300'] },
  { han: '1', by: 'Ron', share: '300', total: '900', pays: ['0', '3 shares −900', '0'] },
  { han: '2', by: 'Ron', share: '500', total: '1,500', pays: ['0', '3 shares −1,500', '0'] },
  { han: '3', by: 'Tsumo', share: '1,000', total: '3,000', pays: ['1 share −1,000', '1 share −1,000', '1 share −1,000'] },
]) {
  test(`${han} han by ${by}: the share, then who pays`, async ({ page, hasTouch }) => {
    const press = (name: string) => (hasTouch ? choice(page, name).tap() : choice(page, name).click());
    await page.goto('/baby');
    const height = (await diagram(page).boundingBox())!.height;
    await press(han);
    await press(by);
    await expect(diagram(page).locator('[aria-pressed="true"]')).toHaveText([han, by]);
    const names = [['Left'], [by === 'Ron' ? 'Across discards' : 'Across'], ['Right'], ['You win', `Share: ${share}`]];
    expect(await seats(page)).toEqual(names);

    await press('Next');
    const paying = pays.map((pay) => pay.split(/ (?=−)/));
    expect(await seats(page)).toEqual(names.map((name, at) => [...name, ...(paying[at] ?? [`+${total}`])]));
    expect((await diagram(page).boundingBox())!.height).toBe(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
    await expect(diagram(page).getByRole('row')).toHaveText(BABY_ROWS);

    await press('Replay');
    expect(await seats(page)).toEqual(names);
  });
}

test('a press anywhere on a row of the table picks it', async ({ page, hasTouch }) => {
  await page.goto('/baby');
  const share = diagram(page).getByRole('cell', { name: '500' });
  await share.scrollIntoViewIfNeeded();
  const box = (await share.boundingBox())!;
  const at = [box.x + box.width - 4, box.y + box.height / 2] as const;
  if (hasTouch) await page.touchscreen.tap(...at);
  else await page.mouse.click(...at);
  await expect(choice(page, '2')).toHaveAttribute('aria-pressed', 'true');
});

test('the payments can be worked by keyboard, which keeps its place', async ({ page }) => {
  await page.goto('/baby');
  await choice(page, '1').focus();
  for (const name of ['2', '3', 'Tsumo', 'Ron', 'Next']) {
    await page.keyboard.press('Tab');
    await expect(choice(page, name)).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(choice(page, 'Replay')).toBeFocused();
  await expect(diagram(page)).toContainText('+3,000');
  await page.keyboard.press('Space');
  await expect(choice(page, 'Next')).toBeFocused();
  await expect(diagram(page)).not.toContainText('+3,000');
});

test('the points travel from each who pays to the winner, unless motion is reduced', async ({ page }) => {
  /** Where each amount in flight starts and ends, from the middle of the winner's. */
  const flights = () =>
    page.evaluate(() => {
      const middle = (element: Element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x + width / 2, y + height / 2] as const;
      };
      const winner = middle(document.querySelector('[data-gets]')!);
      return document.getAnimations().flatMap((animation) => {
        const effect = animation.effect as KeyframeEffect;
        if (effect.pseudoElement !== '::after' || !effect.target!.matches('[data-pays]')) return [];
        const { e, f } = new DOMMatrix(String(effect.getKeyframes().at(-1)!.transform));
        const [x, y] = middle(effect.target!);
        return [Math.hypot(x + e - winner[0], y + f - winner[1])];
      });
    });
  await page.goto('/baby');
  await choice(page, 'Next').click();
  expect(await flights()).toEqual([]);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [by, payers] of [['Tsumo', 3], ['Ron', 1]] as const) {
    await choice(page, by).click();
    // Held as they set out.
    await page.evaluate(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args);
        animation.pause();
        return animation;
      };
    });
    await choice(page, 'Next').click();
    const found = await flights();
    expect(found).toHaveLength(payers);
    for (const miss of found) expect(miss).toBeLessThan(1);
  }
});

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ['/basics', '/efficiency', '/baby']) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next / })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      const right = await page
        .locator('.tile')
        .evaluateAll((all) => Math.max(...all.map((tile) => tile.getBoundingClientRect().right)));
      expect(right, path).toBeLessThanOrEqual(width);
    }
  });
}

test('by keyboard from the road to a first hand', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Baby').press('Enter');
  await button(page, 'Next Tile efficiency').press('Enter');
  await expect(page.getByRole('heading', { name: 'Tile efficiency', level: 1 })).toBeFocused();
  await button(page, 'Next Hand builder: Baby').press('Enter');
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Tile efficiency').tap();
  await button(page, 'Next Hand builder: Baby').tap();
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});
