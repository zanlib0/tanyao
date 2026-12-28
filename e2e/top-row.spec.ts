/** The table's top row: everything in it readable, at every size and with every indicator. */
import { expect, test, type Page } from '@playwright/test';
import type { FixedDeal, LevelId } from '../src/rules';

const SIZES = [[640, 360], [740, 360], [360, 640], [360, 740], [1280, 720]] as const;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const drawn = (page: Page) =>
  page.getByRole('group', { name: 'Your hand', exact: true }).getByRole('button', { name: /just drawn$/ });

async function open(page: Page, level: LevelId, fixed: FixedDeal) {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
  await page.evaluate(() => document.fonts.ready);
}

/** What is wrong with the top row: parts that overlap, are cut off or lie outside the screen. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const bar = document.querySelector('.bar')!;
    const parts: [string, DOMRect][] = [
      ...bar.querySelectorAll('button, .status__item, .switch'),
    ].map((part) => [part.getAttribute('aria-label') ?? part.textContent, part.getBoundingClientRect()]);

    // The name is shown whole or not at all.
    const frame = bar.querySelector('h1')!.getBoundingClientRect();
    const name = bar.querySelector('h1 span')!.getBoundingClientRect();
    if (name.top < frame.bottom - 1) {
      parts.push(['name', name]);
      if (name.right > frame.right + 0.5 || name.bottom > frame.bottom + 0.5) found.push('name cut off');
    }

    for (const [at, [label, box]] of parts.entries()) {
      if (box.left < 0 || box.top < 0 || box.right > innerWidth) found.push(`${label} off screen`);
      for (const [other, its] of parts.slice(at + 1)) {
        if (
          box.left < its.right - 0.5 &&
          its.left < box.right - 0.5 &&
          box.top < its.bottom - 0.5 &&
          its.top < box.bottom - 0.5
        ) {
          found.push(`${label} over ${other}`);
        }
      }
    }
    for (const item of bar.querySelectorAll('.status__item')) {
      const box = item.getBoundingClientRect();
      for (const part of item.querySelectorAll('.tile__box, .status__label')) {
        const its = part.getBoundingClientRect();
        if (its.left < box.left || its.right > box.right || its.top < box.top || its.bottom > box.bottom) {
          found.push(`outside its box: ${item.getAttribute('aria-label')}`);
        }
      }
    }
    // One row, with nothing below it lying over it.
    const below = document.querySelector('.wall')!.getBoundingClientRect().top;
    for (const [label, box] of parts) if (box.bottom > below + 0.5) found.push(`${label} over the wall`);
    // Every tile and call wholly on the screen, with nothing on top of it.
    for (const element of document.querySelectorAll('.river .tile, .holding .tile, .actions .button')) {
      const label = element.getAttribute('aria-label') ?? element.textContent;
      // A tile is pressed a little beyond what is seen of it.
      const box = (element.querySelector('.tile__box') ?? element).getBoundingClientRect();
      if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) {
        found.push(`${label} off screen`);
      }
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      if (!top || !element.contains(top)) found.push(`covered: ${label}`);
    }
    return found;
  });

async function fits(page: Page, when: string) {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => faults(page), `${when}, ${width}x${height}`).toEqual([]);
  }
}

const FOUR_KANS: FixedDeal = { hand: '1111m2222p3333s4s', draws: '4s', replacements: '44s99m' };

const DEALS: [LevelId, FixedDeal, number][] = [
  ['baby', { hand: '147m258p369s1p' }, 0],
  ['junior', { hand: '147m258p369s1p577z' }, 0],
  ['family', FOUR_KANS, 4],
  ['riichi', { ...FOUR_KANS, seat: 'south' }, 4],
];

for (const [level, fixed, kans] of DEALS) {
  test(`${level}: nothing in the top row overlaps or is cut off`, async ({ page }) => {
    test.setTimeout(60_000);
    await open(page, level, fixed);
    await fits(page, 'at the deal');
    const indicators = page.getByRole('group', { name: 'Dora indicators', exact: true }).getByRole('img');
    for (let kan = 1; kan <= kans; kan++) {
      await button(page, 'Kan').click();
      // Asked which, while there is more than one.
      const choice = page.locator('.actions--choose button').first();
      if (await choice.isVisible()) await choice.click();
      await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
      await expect(indicators).toHaveCount(level === 'riichi' ? kan + 1 : 1);
      await fits(page, `after ${kan} Kans`);
    }
    while (!(await page.getByText('Last draw', { exact: true }).isVisible())) await drawn(page).click();
    await fits(page, 'on the last draw');
  });
}

for (const kans of [0, 1, 2, 3, 4]) {
  test(`riichi with ${kans} Kans: the calls stay put and in sight on a short phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page, 'riichi', { ...FOUR_KANS, seat: 'south' });
    for (let kan = 1; kan <= kans; kan++) {
      await button(page, 'Kan').click();
      const choice = page.locator('.actions--choose button').first();
      if (await choice.isVisible()) await choice.click();
      await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
    }
    const place = async () => (await button(page, 'Win').boundingBox())!.y;
    const at = await place();
    for (let turn = 1; turn < 18; turn++) {
      await drawn(page).click();
      expect(await faults(page), `after ${turn} discards`).toEqual([]);
      expect(await place(), `after ${turn} discards`).toBe(at);
    }
    await expect(page.getByText('Last draw', { exact: true })).toBeVisible();
  });
}

test('the arrow is announced as "Levels" and goes there', async ({ page }) => {
  await open(page, 'riichi', FOUR_KANS);
  await expect(button(page, 'Levels')).toHaveText('');
  await button(page, 'Levels').click();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('the level name stands clear of the Seat box, or is hidden and still read out', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, 'riichi', { ...FOUR_KANS, seat: 'south' });
  const heading = page.getByRole('heading', { name: 'Riichi', exact: true });
  const shown = () =>
    heading.evaluate(
      (node) =>
        node.firstElementChild!.getBoundingClientRect().top < node.getBoundingClientRect().bottom - 1,
    );
  await expect.poll(shown).toBe(true);
  // From the end of the word itself, not of the element around it.
  const clear = await heading.evaluate((node) => {
    const word = document.createRange();
    word.selectNodeContents(node.firstElementChild!);
    const seat = document.querySelector('.status__item')!.getBoundingClientRect();
    return seat.left - word.getBoundingClientRect().right;
  });
  expect(clear).toBeGreaterThanOrEqual(8);

  // Every indicator takes the room.
  for (let kan = 1; kan <= 4; kan++) {
    await button(page, 'Kan').click();
    const choice = page.locator('.actions--choose button').first();
    if (await choice.isVisible()) await choice.click();
    await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
  }
  await expect.poll(shown).toBe(false);
  await expect(heading).toHaveCount(1);
});

for (const [width, height, small] of [[360, 640, true], [640, 360, false], [1280, 720, false]] as const) {
  test(`"Names" is a switch at ${width}x${height}, on and off unlike`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 'riichi', FOUR_KANS);
    const names = page.getByRole('switch', { name: 'Names on hover', exact: true });
    const word = page.getByText('Names', { exact: true });
    const fill = () => word.evaluate((node) => getComputedStyle(node).backgroundColor);
    await expect(page.locator('.switch__track')).toBeVisible({ visible: !small });
    await expect(names).not.toBeChecked();
    const off = await fill();
    await word.click();
    await expect(names).toBeChecked();
    expect((await fill()) !== off).toBe(small);
    await names.press('Space');
    await expect(names).not.toBeChecked();
    expect(await fill()).toBe(off);
  });
}
