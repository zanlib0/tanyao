/** The player keeps their own order: dragging, by mouse and touch, and the keyboard. */
import { expect, test, type Page } from '@playwright/test';
import { parseTiles, tileName, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);
const names = (notation: string) => parseTiles(notation).map(tileName);

// Deliberately out of order, so that any sorting would show.
const BABY: FixedDeal = { hand: '9s1m5p3m7s2p8m4s6p1s', draws: '2m9p4p' };

async function open(page: Page, fixed: FixedDeal = BABY, level: LevelId = 'baby') {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
const tiles = (page: Page) => hand(page).getByRole('button');
const tile = (page: Page, notation: string) =>
  hand(page).getByRole('button', { name: new RegExp(`^${escape(name(notation))}`) });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const discards = (page: Page) => page.getByRole('group', { name: 'Discards' }).getByRole('img');
const escape = (text: string) => text.replace(/[()]/g, '\\$&');

/** The names in the order shown, without "just drawn". */
const shown = (page: Page) =>
  tiles(page).evaluateAll((all) =>
    all.map((one) => one.getAttribute('aria-label')!.replace(', just drawn', '')),
  );

const atRest = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);

async function middle(page: Page, notation: string) {
  await atRest(page);
  const box = (await tile(page, notation).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
}

/**
 * How many movements of tiles from place to place are under way, or held part way.
 * What the stylesheet animates, such as the neighbours parting, is not counted.
 */
const travelling = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((one) => !(one instanceof CSSAnimation) && !(one instanceof CSSTransition)).length,
  );

type Spot = { x: number; y: number };

/** A pointer that can be held down, by mouse or by finger. */
async function pointer(page: Page, kind: 'mouse' | 'touch') {
  if (kind === 'mouse') {
    return {
      down: async (at: Spot) => {
        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
      },
      move: (at: Spot) => page.mouse.move(at.x, at.y, { steps: 8 }),
      up: () => page.mouse.up(),
    };
  }
  const session = await page.context().newCDPSession(page);
  let last = { x: 0, y: 0 };
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', at?: Spot) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at ? [{ x: at.x, y: at.y }] : [],
    });
  return {
    down: async (at: Spot) => {
      last = at;
      await send('touchStart', at);
    },
    move: async (at: Spot) => {
      for (let step = 1; step <= 8; step++) {
        await send('touchMove', {
          x: last.x + ((at.x - last.x) * step) / 8,
          y: last.y + ((at.y - last.y) * step) / 8,
        });
      }
      last = at;
    },
    up: () => send('touchEnd'),
    cancel: () => send('touchCancel'),
  };
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the hand stays as dealt, through draws and discards', async ({ page }) => {
  await open(page);
  const dealt = names('9s1m5p3m7s2p8m4s6p1s');
  expect(await shown(page)).toEqual([...dealt, name('2m')]);
  // A held tile goes: the gap closes, and the drawn tile joins at the right.
  await tile(page, '5p').click();
  const kept = [...dealt.filter((one) => one !== name('5p')), name('2m')];
  expect(await shown(page)).toEqual([...kept, name('9p')]);
  // The drawn tile goes: nothing moves.
  await drawn(page).click();
  expect(await shown(page)).toEqual([...kept, name('4p')]);
});

for (const kind of ['mouse', 'touch'] as const) {
  test.describe(`dragging by ${kind}`, () => {
    test.use({ hasTouch: kind === 'touch' });

    test('within the hand, without discarding', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await open(page);
      const finger = await pointer(page, kind);
      // A drag begun during the deal. The flights are held, so that only the drag can end them.
      const dealt = (await tile(page, '9s').boundingBox())!;
      await page.evaluate(() => document.getAnimations().forEach((one) => one.pause()));
      expect(await travelling(page)).toBeGreaterThan(0);
      const held = { x: dealt.x + dealt.width / 2, y: dealt.y + dealt.height / 2 };
      await finger.down(held);
      await finger.move({ x: held.x, y: held.y - 30 });
      await expect(page.locator('[data-dragging]')).not.toHaveCount(0);
      expect(await travelling(page)).toBe(0);
      // Put back where it was.
      await finger.move(held);
      await finger.up();

      const from = await middle(page, '9s');
      const to = await middle(page, '3m');
      await finger.down(from);
      await finger.move(to);
      await finger.up();
      expect((await shown(page)).slice(0, 5)).toEqual(
        names('1m5p3m9s7s'),
      );
      await expect(discards(page)).toHaveCount(0);
      // The next press is a press again.
      await tile(page, '7s').click();
      await expect(discards(page)).toHaveCount(1);
    });

    test('the drawn tile into the hand keeps its mark until the next discard', async ({ page }) => {
      await open(page);
      const from = await middle(page, '2m');
      const to = await middle(page, '1m');
      const finger = await pointer(page, kind);
      await finger.down(from);
      await finger.move(to);
      await finger.up();
      await expect(tiles(page).nth(1)).toHaveAccessibleName(`${name('2m')}, just drawn`);
      await expect(discards(page)).toHaveCount(0);
      await tile(page, '1s').click();
      await expect(tiles(page).nth(1)).toHaveAccessibleName(name('2m'));
    });

    test('letting go outside the hand, or back where it began, changes nothing', async ({ page }) => {
      await open(page);
      const before = await shown(page);
      const from = await middle(page, '5p');
      const finger = await pointer(page, kind);
      await finger.down(from);
      await finger.move({ x: from.x, y: 30 });
      await finger.up();
      await atRest(page);
      await finger.down(from);
      await finger.move({ x: from.x + 120, y: from.y });
      await finger.move(from);
      await finger.up();
      expect(await shown(page)).toEqual(before);
      await expect(discards(page)).toHaveCount(0);
      await expect(page.locator('[data-dragging]')).toHaveCount(0);
      await expect(hand(page).locator('[style*="transform"]')).toHaveCount(0);
    });
  });
}

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('a long press then a drag closes the name and moves the tile', async ({ page }) => {
    await open(page);
    await page.getByText('Names', { exact: true }).click();
    const from = await middle(page, '9s');
    const to = await middle(page, '3m');
    const finger = await pointer(page, 'touch');
    await finger.down(from);
    await expect(page.locator('.tile__name')).toHaveText(name('9s'));
    await finger.move(to);
    await expect(page.locator('.tile__name')).toHaveCount(0);
    await finger.up();
    await expect(tiles(page).nth(3)).toHaveAccessibleName(name('9s'));
    await expect(discards(page)).toHaveCount(0);
    await expect(page.locator('.tile__name')).toHaveCount(0);
  });

  test('an interrupted touch puts the tile back, and dragging does not scroll', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 420 });
    await open(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    const before = await shown(page);
    await tile(page, '9s').scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    const from = await middle(page, '9s');
    const finger = await pointer(page, 'touch');
    await finger.down(from);
    await finger.move({ x: from.x + 90, y: from.y - 60 });
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    await finger.cancel!();
    await expect(page.locator('[data-dragging]')).toHaveCount(0);
    expect(await shown(page)).toEqual(before);
    await expect(discards(page)).toHaveCount(0);
    // Away from the tiles the page still scrolls.
    expect(await page.evaluate(() => getComputedStyle(document.body).touchAction)).toBe('auto');
  });
});

test.describe('a long hand in two rows', () => {
  const JUNIOR: FixedDeal = { hand: '9s1m5p3m7s2p8m4s6p1s5z6z7z', draws: '2m9p' };

  for (const kind of ['mouse', 'touch'] as const) {
    test.describe(kind, () => {
      test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });

      test('a tile is dragged between the rows', async ({ page }) => {
        await open(page, JUNIOR, 'junior');
        const from = await middle(page, '9s');
        const to = await middle(page, '1s');
        expect(to.y).toBeGreaterThan(from.y + 30);
        const finger = await pointer(page, kind);
        await finger.down(from);
        await finger.move(to);
        await finger.up();
        await expect(tiles(page).nth(9)).toHaveAccessibleName(name('9s'));
        await expect(discards(page)).toHaveCount(0);
        // And back up again.
        const up = await middle(page, '1m');
        const low = await middle(page, '9s');
        await finger.down(low);
        await finger.move(up);
        await finger.up();
        await expect(tiles(page).first()).toHaveAccessibleName(name('9s'));
        await expect(discards(page)).toHaveCount(0);
      });
    });
  }

  for (const size of [
    { width: 360, height: 740 },
    { width: 740, height: 360 },
    { width: 1440, height: 900 },
  ]) {
    test(`placing the drawn tile moves no calls and resizes nothing at ${size.width}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await open(page, JUNIOR, 'junior');
      for (let pass = 0; pass < 2; pass++) {
        await atRest(page);
        const layout = () =>
          page.evaluate(() => ({
            calls: document.querySelector('.near .actions')!.getBoundingClientRect().toJSON(),
            tile: document.querySelector('.hand .tile__box')!.getBoundingClientRect().width,
          }));
        // Put back apart, by discarding and reloading, before each pass.
        const before = await layout();
        await drawn(page).focus();
        await page.keyboard.press('Shift+ArrowLeft');
        await expect(hand(page).locator('.hand__held [data-piece]')).toHaveCount(14);
        await atRest(page);
        expect(await layout()).toEqual(before);
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(sideways).toBeLessThanOrEqual(0);
        // Every tile is wholly on the screen.
        for (const box of await tiles(page).evaluateAll((all) =>
          all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect),
        )) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        }
        await drawn(page).click();
      }
    });
  }
});

test('Escape mid-drag keeps the Riichi choice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await page.getByRole('button', { name: 'Riichi', exact: true }).click();
  const before = await shown(page);
  const from = await middle(page, '9s');
  const to = await middle(page, '3m');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  // Other keys do nothing meanwhile.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-dragging]')).toHaveCount(0);
  await page.mouse.up();
  expect(await shown(page)).toEqual(before);
  await expect(discards(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel Riichi' })).toBeVisible();
  // Arranging keeps the choice and the message.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Choose a discard');
  await expect(discards(page)).toHaveCount(0);
});

test('Escape mid-drag keeps the Kan choice', async ({ page }) => {
  await open(page, { hand: '9s1111m7s2222p4s5p8s', draws: '7z' }, 'family');
  await page.getByRole('button', { name: 'Kan', exact: true }).click();
  const choice = page.getByRole('group', { name: 'Which Kan?' });
  const from = await middle(page, '9s');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 100, from.y, { steps: 8 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(choice).toBeVisible();
  await expect(discards(page)).toHaveCount(0);
});

test('after a Kan the rest keep their order, and the drawn tile joins first', async ({ page }) => {
  await open(
    page,
    { hand: '9s1m7s1m4s1m5p2p8s3p6z5z7z', draws: '1m', replacements: '6s' },
    'family',
  );
  await page.getByRole('button', { name: 'Kan', exact: true }).click();
  await expect(drawn(page)).toHaveAccessibleName(`${name('6s')}, just drawn`);
  expect(await shown(page)).toEqual(names('9s7s4s5p2p8s3p6z5z7z6s'));
});

test('a locked hand can still be arranged after Riichi', async ({ page }) => {
  await open(page, { hand: '7p3s2s8s7s4s6s3p3p7p', draws: '1m9m' });
  await page.getByRole('button', { name: 'Riichi', exact: true }).click();
  await drawn(page).click();
  await tile(page, '8s').focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(tiles(page).nth(2)).toHaveAccessibleName(name('8s'));
  await expect(page.getByRole('status')).toContainText('locked');
});

test('Shift and the arrows move a tile, keep focus on it and say where it is', async ({ page }) => {
  await open(page);
  const said = page.locator('[aria-live]').first();
  await tile(page, '9s').focus();
  await page.keyboard.press('Shift+ArrowLeft');
  // No wrapping.
  await expect(tiles(page).first()).toHaveAccessibleName(name('9s'));
  await page.keyboard.press('Shift+ArrowRight');
  await expect(tiles(page).nth(1)).toHaveAccessibleName(name('9s'));
  await expect(tile(page, '9s')).toBeFocused();
  await expect(said).toHaveText(`${name('9s')}, position 2 of 10`);

  await drawn(page).focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(hand(page).locator('.hand__drawn [data-piece]')).toHaveCount(1);
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(hand(page).locator('.hand__drawn [data-piece]')).toHaveCount(0);
  await expect(drawn(page)).toBeFocused();
  await expect(said).toHaveText(`${name('2m')}, position 11 of 11`);
  await page.keyboard.press('Shift+ArrowRight');
  await expect(tiles(page).last()).toHaveAccessibleName(`${name('2m')}, just drawn`);
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(tiles(page).nth(9)).toHaveAccessibleName(`${name('2m')}, just drawn`);

  // Arrows alone still walk, and Enter still discards.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(discards(page)).toHaveCount(1);
});

test('a small wobble is still a press', async ({ page }) => {
  await open(page);
  const from = await middle(page, '5p');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 2, from.y + 1);
  await page.mouse.up();
  await expect(discards(page)).toHaveCount(1);
});

test('on a narrow phone Baby stands in two rows, and a tile is dragged between them', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  const boxes = await hand(page)
    .locator('.tile__box')
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
  expect(boxes).toHaveLength(11);
  expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(2);
  expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(44);

  const before = await shown(page);
  const mouse = await pointer(page, 'mouse');
  // The first of the top row onto the second of the bottom row.
  await mouse.down(await middle(page, '9s'));
  await mouse.move(await middle(page, '4s'));
  await mouse.up();
  const after = await shown(page);
  expect(after.indexOf(name('9s'))).toBe(before.indexOf(name('4s')));
  expect(await discards(page).count()).toBe(0);
});
