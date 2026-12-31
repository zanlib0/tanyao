/** A phone on its side: each step of the wall, Kan and furiten diagrams is in view with its picture and button. */
import { expect, test, type Locator, type Page } from '@playwright/test';

const SIZES = [
  [640, 360],
  [740, 360],
] as const;

test.use({ hasTouch: true });

const button = (within: Locator, name: string) => within.getByRole('button', { name, exact: true });

/**
 * Scrolls the diagram up to the top bar, once: nothing after this scrolls. It stops where a
 * focused control would, so the keyboard moves nothing either.
 */
const scrollTo = (part: Locator) => part.evaluate((element) => element.scrollIntoView());

/** What is not wholly on the screen below the top bar, of these and everything drawn in them. */
const hidden = (page: Page, selectors: readonly string[]) =>
  page.evaluate((all) => {
    const top = document.querySelector('.topbar')!.getBoundingClientRect().bottom;
    const root = document.documentElement;
    const found = root.scrollWidth > root.clientWidth ? ['scrolls sideways'] : [];
    for (const selector of all) {
      const parts = document.querySelectorAll(`${selector}, ${selector} :is(svg *, .tile__box, button)`);
      if (parts.length === 0) found.push(`missing: ${selector}`);
      for (const part of parts) {
        const box = part.getBoundingClientRect();
        if (box.width === 0) continue;
        if (
          box.top < top - 0.5 ||
          box.left < -0.5 ||
          box.right > root.clientWidth + 0.5 ||
          box.bottom > root.clientHeight + 0.5
        ) {
          found.push(`out of view: ${selector} ${part.nodeName} ${part.textContent}`);
        }
      }
    }
    return found;
  }, selectors);

/** Where these lie on the screen. Polled, as a button dips while it is pressed. */
const places = (page: Page, selectors: readonly string[]) =>
  page.evaluate(
    (all) => all.map((selector) => JSON.stringify(document.querySelector(selector)!.getBoundingClientRect())),
    selectors,
  );

const WALL = '.wall-diagram .wall-map';
const CONTROLS = [1, 2, 3].map((at) => `.wall-diagram__controls button:nth-child(${at})`);
const WALL_STEP = '.wall-diagram__steps li[aria-current="step"]';

for (const [width, height] of SIZES) {
  test(`${width}x${height}: the wall, its buttons and the step stay in view`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./riichi');
    await page.evaluate(() => document.fonts.ready);
    const diagram = page.locator('.wall-diagram');
    await scrollTo(diagram);
    const still = await places(page, [WALL, ...CONTROLS]);

    const seen = async (step: number) => {
      await expect(page.locator('.wall-diagram__steps li').filter({ visible: true })).toHaveCount(1);
      await expect(page.locator(WALL_STEP)).toBeVisible();
      expect(await hidden(page, [WALL, ...CONTROLS, WALL_STEP]), `step ${step}`).toEqual([]);
      await expect.poll(() => places(page, [WALL, ...CONTROLS]), `step ${step}`).toEqual(still);
      // The smallest words, an initial on a single tile, as they are drawn.
      const smallest = await page.locator(WALL).evaluate((svg: SVGSVGElement) => {
        const sizes = [...svg.querySelectorAll('text')].map((text) => parseFloat(getComputedStyle(text).fontSize));
        return Math.min(...sizes) * svg.getScreenCTM()!.a;
      });
      expect(smallest, `step ${step}`).toBeGreaterThanOrEqual(11.5);
    };

    // By mouse, touch and keyboard.
    for (let step = 1; step < 7; step++) {
      await seen(step);
      await button(diagram, 'Next').tap();
    }
    await seen(7);
    await button(diagram, 'Replay').click();
    await seen(1);
    for (let step = 1; step < 7; step++) await button(diagram, 'Next').click();
    await button(diagram, 'Back').press('Enter');
    await seen(6);
    await button(diagram, 'Roll again').click();
    await seen(1);
  });

  test(`${width}x${height}: every Kan, its button and the step stay in view`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./riichi/kan');
    await page.evaluate(() => document.fonts.ready);
    const diagram = page.locator('.call-diagram');
    const step = '.call-diagram__steps li[aria-current="step"]';
    const next = '.call-table__corner button';
    const picture = ['.kan-table .dead-wall', '.kan-table .call-table'];

    for (const [kan, sources] of [
      ['Closed', [undefined]],
      ['Open', ['Left', 'Across', 'Right']],
      ['Added', ['Left', 'Across', 'Right']],
    ] as const) {
      for (const from of sources) {
        await button(diagram, kan).click();
        if (from) await button(diagram, from).tap();
        await scrollTo(page.locator(picture[0]!));
        const still = await places(page, [...picture, next]);
        for (let at = 1; at <= 5; at++) {
          const when = `${kan} ${from ?? ''}, step ${at}`;
          await expect(page.locator('.call-diagram__steps li').filter({ visible: true })).toHaveCount(1);
          expect(await hidden(page, [...picture, next, step]), when).toEqual([]);
          await expect.poll(() => places(page, [...picture, next]), when).toEqual(still);
          if (at < 5) await button(diagram, 'Next').press('Enter');
        }
        await button(diagram, 'Replay').click();
        await expect.poll(() => places(page, [...picture, next]), `${kan}, again`).toEqual(still);
      }
    }
  });
}

for (const [width, height] of [...SIZES, [844, 390]] as const) {
  test(`${width}x${height}: Across's hand, the answer, your hand and the button stay in view`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./family');
    await page.evaluate(() => document.fonts.ready);
    const diagram = page.locator('.call-diagram');
    const next = '.furiten-table .call-table__corner button';
    const parts = ['.possible-hand', '.furiten-answer', '.furiten-table .call-table__hand'];
    const discards = ['across', 'left', 'you', 'right'].map((place) => `.furiten-table .call-table__seat--${place}`);
    const all = [...parts, ...discards, '.across-hand', next];
    await scrollTo(diagram);
    const still = await places(page, all);

    /** The words of the answer are inside its place, and clear of the hand under them. */
    const seen = async (when: string) => {
      expect(await hidden(page, all), when).toEqual([]);
      const spare = await page.locator('.furiten-answer').evaluate((box) => {
        const words = document.createRange();
        words.selectNodeContents(box);
        const hand = document.querySelector('.furiten-table .call-table__hand')!.getBoundingClientRect();
        return hand.top - words.getBoundingClientRect().bottom;
      });
      expect(spare, when).toBeGreaterThanOrEqual(0);
      await expect.poll(() => places(page, all), when).toEqual(still);
    };

    await seen('opening');
    const yours = diagram.getByRole('group', { name: 'Your hand', exact: true }).getByRole('button');
    await expect(yours).toHaveCount(13);
    for (let step = 1; step <= 4; step++) {
      await expect(page.locator(parts[1]!)).toContainText('Press a tile in your hand.');
      await seen(`step ${step}`);
      for (const [at, tile] of (await yours.all()).entries()) {
        expect((await tile.boundingBox())!.width).toBeGreaterThanOrEqual(40);
        await tile.tap();
        await expect(page.locator(parts[1]!)).toContainText('If they had this hand, waiting on');
        await seen(`step ${step}, tile ${at + 1}`);
      }
      if (step < 4) await button(diagram, 'Next').tap();
    }
  });
}

// Upright, on a desktop, and just too tall or too narrow to stand in two.
for (const [width, height] of [
  [360, 740],
  [1280, 800],
  [640, 481],
  [639, 360],
] as const) {
  test(`${width}x${height}: each diagram stands over all its steps`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [address, picture, steps, count] of [
      ['./riichi', WALL, '.wall-diagram__steps li', 7],
      ['./riichi/kan', '.kan-table', '.call-diagram__steps li', 5],
      ['./family', '.furiten-table', '.call-diagram__steps li', 4],
    ] as const) {
      await page.goto(address);
      await expect(page.locator(steps)).toHaveCount(count);
      const above = (await page.locator(picture).boundingBox())!;
      const below = (await page.locator(steps).first().boundingBox())!;
      expect(above.y + above.height).toBeLessThanOrEqual(below.y);
    }
  });
}
