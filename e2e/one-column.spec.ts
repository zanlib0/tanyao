import { expect, test, type Page } from '@playwright/test';

/** A phone, one on its side two ways, and a desktop. */
const SIZES = [
  [360, 740],
  [640, 360],
  [844, 390],
  [1280, 720],
] as const;

/** Each page, with the runs of sections that are read one after another. */
const PAGES: readonly { path: string; runs: readonly (readonly [string, number])[] }[] = [
  { path: 'basics', runs: [['.basics > section', 5]] },
  { path: 'tiles', runs: [['.drill__tiles > li', 9]] },
  { path: 'tiles/dragons', runs: [['.drill__tiles > li', 3]] },
  { path: 'tiles/winds', runs: [['.drill__tiles > li', 4]] },
  { path: 'scoring', runs: [['.basics > section', 5], ['.basics > section:first-of-type ol > li', 3]] },
  {
    path: 'scoring/han',
    runs: [
      ['.basics > section', 3],
      ['.han-scan > li', 4],
      ['.han-example > li', 4],
      ['.limits tbody tr', 5],
    ],
  },
  { path: 'fu', runs: [['.fu-guide > section', 4], ['.fu-chart > li', 6], ['.fu-example > li', 4]] },
  { path: 'fu/hands', runs: [['.fu-guide > section', 4], ['.fu-chart > li', 6], ['.fu-example > li', 4]] },
  {
    path: 'fu/points',
    runs: [
      ['.fu-guide > section', 4],
      ['.fu-points__algorithm > li', 3],
      ['.limits tbody tr', 5],
    ],
  },
];

const boxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    }),
  );

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

for (const [width, height] of SIZES) {
  test(`what is read before playing runs down one column at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const { path, runs } of PAGES) {
      await page.goto(`./${path}`);
      const where = path;

      for (const [selector, count] of runs) {
        const found = await boxes(page, selector);
        expect(found, where).toHaveLength(count);
        for (let next = 1; next < count; next++) {
          expect(found[next]!.top, `${where}: ${selector} ${next}`).toBeGreaterThanOrEqual(found[next - 1]!.bottom);
        }
      }

      // One column, in the middle and no wider than 30rem.
      const [column] = await boxes(page, `main > :first-child`);
      expect(column!.right - column!.left, where).toBeLessThanOrEqual(480);
      const inner = await page.evaluate(() => document.documentElement.clientWidth);
      expect(Math.abs(column!.left - (inner - column!.right)), where).toBeLessThanOrEqual(1);

      // Nothing runs out of the column, and no group of tiles breaks.
      const faults = await page.evaluate(() => {
        const inner = document.documentElement.clientWidth;
        const main = document.querySelector('main')!;
        const edges = main.getBoundingClientRect();
        const { paddingLeft, paddingRight } = getComputedStyle(main);
        const out = [...main.querySelectorAll('*')].filter((element) => {
          const { left, right } = element.getBoundingClientRect();
          return (
            !element.closest('.visually-hidden') &&
            !element.matches('option') &&
            (left < edges.left + parseFloat(paddingLeft) - 0.5 || right > edges.right - parseFloat(paddingRight) + 0.5)
          );
        });
        const broken = [...document.querySelectorAll('main .group')].filter(
          // The winning tile of a hand in its groups stands proud; sideways tiles sit level at the bottom.
          (group) =>
            new Set(
              [...group.querySelectorAll('.tile:not(.reveal .tile--winning)')].map((tile) =>
                Math.round(tile.getBoundingClientRect().bottom),
              ),
            ).size > 1,
        );
        return {
          scrolls: document.documentElement.scrollWidth > inner,
          out: out.map((element) => element.outerHTML.slice(0, 80)),
          broken: broken.length,
        };
      });
      expect(faults, where).toEqual({ scrolls: false, out: [], broken: 0 });

      // A whole hand stays in one row.
      const rows = await page.locator('main :is(.basics__hand, .fu-example .fu-piece)').evaluateAll((all) =>
        all.map((row) => new Set([...row.children].map((part) => part.getBoundingClientRect().top)).size),
      );
      expect(rows, where).toEqual(rows.map(() => 1));

      // What a tile means stays beside it.
      if (path.startsWith('tiles')) {
        const tiles = await boxes(page, '.drill__tiles .tile');
        const words = await boxes(page, '.drill__tiles li > span:last-child');
        tiles.forEach((tile, index) => {
          expect(words[index]!.left, where).toBeGreaterThanOrEqual(tile.right);
          expect(words[index]!.top, where).toBeLessThan(tile.bottom);
        });
      }
    }
  });
}
