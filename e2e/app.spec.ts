import { expect, test, type Locator, type Page } from '@playwright/test';
import { tileName, parseTiles, type FixedDeal, type LevelId } from '../src/rules';

const name = (notation: string) => tileName(parseTiles(notation)[0]!);

/** Opens a Baby hand with chosen tiles. */
async function deal(page: Page, fixed: FixedDeal) {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto('./?level=baby&seed=1');
}

const hand = (page: Page) => page.getByRole('group', { name: 'Your hand' });
/** The level's stop on the road, not the way to the last level above it. */
const level = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Levels' }).getByRole('button', { name: `Hand builder: ${name}` });
const drawn = (page: Page) => hand(page).getByRole('button', { name: /just drawn$/ });
const win = (page: Page) => page.getByRole('button', { name: 'Win', exact: true });
const riichi = (page: Page) => page.getByRole('button', { name: 'Riichi', exact: true });
const message = (page: Page) => page.getByRole('status');
const title = (page: Page) => page.locator('.result__title');
const discards = (page: Page) => page.getByRole('group', { name: 'Discards', exact: true }).getByRole('img');

/** Nothing may be wider than the screen. */
const fits = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the built site loads from the root with no failed requests', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (entry) => entry.type() === 'error' && problems.push(entry.text()));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    if (new URL(response.url()).hostname !== 'localhost') problems.push(`outside: ${response.url()}`);
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Tanyao' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
  await fits(page);
  expect(problems).toEqual([]);
});

test('a Junior win with Riichi, dora and uradora', async ({ page }) => {
  // A whole hand with animations on, as it is played.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const fixed = {
    hand: '234678s333p678m7p',
    draws: '1m7p',
    doraIndicators: '2p',
    uraIndicators: '6p',
  };
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto('./?level=junior&seed=1');
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  const indicator = page.getByRole('group', { name: 'Dora indicators', exact: true });
  await expect(indicator.getByRole('img')).toHaveAccessibleName(name('2p'));
  await expect(page.getByRole('group', { name: 'Uradora indicators' })).toHaveCount(0);
  await fits(page);

  await riichi(page).click();
  await drawn(page).click();
  // The call on the table takes no presses.
  // The word by itself, not the button of the same name.
  const call = page.getByRole('paragraph', { includeHidden: true }).filter({ hasText: /^Riichi$/ });
  await expect(call).toBeVisible();
  expect(
    await call.evaluate((word) => {
      const { x, y, width, height } = word.getBoundingClientRect();
      return word.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }),
  ).toBe(false);
  await win(page).click();

  await expect(indicator.getByRole('img').first()).toHaveAccessibleName(name('2p'));
  await expect(indicator.getByRole('img').last()).toHaveAccessibleName(name('3p'));
  const ura = page.getByRole('group', { name: 'Uradora indicators' });
  await expect(ura.getByRole('img').first()).toHaveAccessibleName(name('6p'));
  const yaku = page.getByRole('table', { name: 'Yaku' });
  await expect(yaku.getByRole('row', { name: 'Dora 3 han', exact: true })).toBeVisible();
  await expect(yaku.getByRole('row', { name: 'Uradora 2 han' })).toBeVisible();
  // Menzen Tsumo, Riichi, Tanyao and five dora.
  await expect(yaku.getByRole('row', { name: 'Total 8 han' })).toBeVisible();
  await expect(page.getByText('A share of 4,000')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Winning hand' }).getByRole('img')).toHaveCount(14);
  await fits(page);
});

test('a Kan followed by a Rinshan win', async ({ page }) => {
  // A whole hand with animations on, as it is played.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const fixed = { hand: '111m234p567p78s99p', draws: '1m', replacements: '6s' };
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto('./?level=family&seed=1');
  await expect(page.getByText('16 left', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Kan', exact: true }).click();
  const kan = page.getByRole('group', { name: 'Closed Kan' });
  await expect(kan.getByRole('img')).toHaveCount(4);
  await expect(kan.getByRole('img', { name: name('1m') })).toHaveCount(2);
  await expect(kan.getByRole('img', { name: 'face-down tile' })).toHaveCount(2);
  await expect(drawn(page)).toHaveAccessibleName(`${name('6s')}, just drawn`);
  // The replacement used no draw.
  await expect(page.getByText('16 left', { exact: true })).toBeVisible();
  await fits(page);

  await win(page).click();
  const yaku = page.getByRole('table', { name: 'Yaku' });
  await expect(yaku).toContainText('After a Kan');
  const reveal = page.getByRole('group', { name: 'Winning hand' });
  await expect(reveal.getByRole('img')).toHaveCount(15);
  await expect(reveal.getByRole('group', { name: 'Kan' })).toBeVisible();
  await fits(page);
});

test('with two Kans to choose from, the player picks one', async ({ page }) => {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ hand: '1111m2222p567s9s9p', draws: '7z' }],
  });
  await page.goto('./?level=family&seed=1');
  const kanButton = page.getByRole('button', { name: 'Kan', exact: true });
  const choice = page.getByRole('group', { name: 'Which Kan?' });
  await kanButton.click();
  await expect(choice.getByRole('button')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(choice).toHaveCount(0);
  await expect(kanButton).toBeFocused();

  await kanButton.click();
  await choice.getByRole('button', { name: `Kan of ${name('2p')}` }).press('Enter');
  await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(1);
  // By keyboard, focus is not lost with the choice.
  await expect(kanButton).toBeFocused();
  await kanButton.click();
  await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(2);
  await kanButton.click();
  await expect(message(page)).toHaveText('Kan needs four of a kind.');
  await fits(page);
});

test('on a narrow phone a long hand stands in two rows of readable tiles', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./?level=junior&seed=3');
  const boxes = await hand(page)
    .locator('.tile__box')
    .evaluateAll((tiles) => tiles.map((tile) => tile.getBoundingClientRect().toJSON() as DOMRect));
  expect(boxes).toHaveLength(14);
  expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(2);
  expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(40);
  await fits(page);
});

test('choosing a level deals a hand, and it is remembered', async ({ page }) => {
  await page.goto('./');
  await level(page, 'Baby').click();
  await expect(hand(page).getByRole('button')).toHaveCount(11);
  await expect(page.getByText('29 left', { exact: true })).toBeVisible();
  expect(page.url()).toMatch(/level=baby&seed=\d+/);

  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(level(page, 'Baby')).toHaveAttribute('aria-current', 'true');
});

test('a seed in the URL gives the same hand again', async ({ page }) => {
  const labels = () =>
    hand(page)
      .getByRole('button')
      .evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')));
  await page.goto('./?level=baby&seed=42');
  const first = await labels();
  await page.reload();
  expect(await labels()).toEqual(first);
});

test('win', async ({ page }) => {
  await deal(page, { hand: '345p666s789s9p', draws: '9p' });
  await win(page).click();
  await expect(title(page)).toHaveText('Complete');
  await expect(title(page)).toBeFocused();
  const reveal = page.getByRole('group', { name: 'Winning hand' });
  await expect(reveal.getByRole('img')).toHaveCount(11);
  await expect(reveal.getByRole('group', { name: 'Sequence' })).toHaveCount(2);
  await expect(reveal.getByRole('group', { name: 'Triplet' })).toHaveCount(1);
  await expect(reveal.getByRole('group', { name: 'Pair' })).toHaveCount(1);
  await expect(page.getByRole('table', { name: 'Yaku' })).toContainText('Fully Concealed Hand');
  await expect(page.getByText('A share of 300')).toBeVisible();
  await expect(page.getByText('By Tsumo: 300 from each')).toBeVisible();
  await expect(
    page.getByText('No Ron on this hand: its only yaku is Fully Concealed Hand.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Missed wins' })).toHaveCount(0);
  await fits(page);

  await page.getByRole('button', { name: 'New hand' }).click();
  await expect(hand(page).getByRole('button')).toHaveCount(11);
});

test('who pays stays below the share on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  // Blessing of Heaven: the longest figures there are.
  const fixed = { hand: '234m567m23p678s55s', draws: '4p', doraIndicators: '5z', uraIndicators: '5z' };
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto('./?level=family&seed=1');
  await win(page).click();
  const [share, who] = [page.locator('.points-paid > p').first(), page.locator('.points-paid > p').last()];
  await expect(share).toHaveText('A share of 8,000');
  await expect(who).toHaveText('By Tsumo: 8,000 from each');
  for (const [width, height] of [[740, 360], [667, 375], [640, 360], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(async () => (await who.boundingBox())!.y - (await share.boundingBox())!.y, `${width}x${height}`)
      .toBeGreaterThanOrEqual((await share.boundingBox())!.height - 1);
    await fits(page);
  }
});

test('a wrong win is explained and changes nothing', async ({ page }) => {
  await deal(page, { hand: '345p666s789s1p', draws: '9p' });
  const before = await hand(page).innerHTML();
  await win(page).click();
  await expect(message(page)).toHaveText('Needs a pair.');
  expect(await hand(page).innerHTML()).toBe(before);
  await expect(page.getByText('29 left', { exact: true })).toBeVisible();
  await drawn(page).click();
  await expect(message(page)).toHaveText('');
});

test('Riichi, then win', async ({ page }) => {
  await deal(page, { hand: '234678s33p77p', draws: '1m3p' });
  await riichi(page).click();
  await expect(message(page)).toContainText('Choose a discard');
  await drawn(page).click();
  await expect(discards(page)).toHaveAccessibleName(`${name('1m')}, sideways`);
  await expect(message(page)).toContainText('locked');
  // Locked: only the drawn tile can go.
  await hand(page).getByRole('button').first().click();
  await expect(message(page)).toContainText('Hand locked.');
  await win(page).click();
  await expect(page.getByRole('table', { name: 'Yaku' })).toContainText('Riichi');
  await expect(page.getByText('A share of 1,000')).toBeVisible();
  // Riichi would have carried a Ron.
  await expect(page.getByText(/^No Ron on this hand/)).toHaveCount(0);
});

test('yaku that a discard would have lost are warned about too', async ({ page }) => {
  // Three Concealed Triplets, the third completed by the winning tile.
  await page.addInitScript((hook) => (window.tanyaoTest = hook), {
    deals: [{ hand: '111m444p77s234m99p', draws: '5z7s', opponents: '1m2m3m' }],
  });
  await page.goto('./?level=family&seed=1');
  const warning = page.getByText('No Ron on this hand: its yaku all need a self-draw.', { exact: true });
  // Past the first turn, where the win would be a yakuman.
  await drawn(page).click();
  await expect(drawn(page)).toHaveAccessibleName(`${name('7s')}, just drawn`);
  // Only once the hand is won.
  await expect(page.getByText(/No Ron on this hand/)).toHaveCount(0);
  await win(page).click();
  await expect(warning).toBeVisible();
  await expect(page.getByRole('table', { name: 'Yaku' })).toContainText('Three Concealed Triplets');
  await fits(page);
});

test('an unready Riichi is refused at the discard, and can be cancelled', async ({ page }) => {
  await deal(page, { hand: '147m258p369s1p', draws: '2m' });
  await riichi(page).click();
  await drawn(page).click();
  await expect(message(page)).toContainText('Not ready after discarding');
  await page.getByRole('button', { name: 'Cancel Riichi' }).click();
  await expect(riichi(page)).toBeVisible();
});

test('a missed win is told when it happens and again in the result', async ({ page }) => {
  await deal(page, { hand: '345p666s789s9p', draws: '9p1m9p' });
  await drawn(page).click();
  await expect(message(page)).toHaveText('Missed win');
  await expect(page.locator('[aria-live]').first()).toHaveText(
    `Discarded ${name('9p')}. Drew ${name('1m')}. 28 draws left.`,
  );
  await drawn(page).click();
  await win(page).click();
  await expect(page.getByText('Missed win, turn 1')).toBeVisible();
  await fits(page);
});

test('running out of draws, by keyboard', async ({ page }) => {
  // A whole hand with animations on, as it is played.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await deal(page, { hand: '147m258p369s1p' });
  await drawn(page).focus();
  for (let turn = 1; turn <= 30; turn++) {
    // Focus stays on the drawn tile from one draw to the next.
    await expect(drawn(page)).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(title(page)).toHaveText('Out of draws');
  await expect(title(page)).toBeFocused();
  await expect(page.getByRole('group', { name: 'Your final hand' }).getByRole('img')).toHaveCount(10);
  await fits(page);
  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

const LATE: [string, LevelId, FixedDeal, number][] = [
  ['Baby', 'baby', { hand: '147m258p369s1p' }, 0],
  ['Junior', 'junior', { hand: '147m258p369s1p577z' }, 0],
  ['Family with a Kan', 'family', { hand: '1111m258p369s577z' }, 1],
  ['Family with three Kans', 'family', { hand: '1111m2222m3333m1p', draws: '9p' }, 3],
];

for (const [label, level, fixed, kans] of LATE) {
  test(`${label}: on the last draw everything is in reach`, async ({ page }) => {
    await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
    await page.goto(`./?level=${level}&seed=1`);
    for (let kan = 1; kan <= kans; kan++) {
      await page.getByRole('button', { name: 'Kan', exact: true }).click();
      // Asked which, while there is more than one.
      if (kan < kans) await page.locator('.actions--choose button').first().click();
      await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(kan);
    }
    const draws = level === 'family' ? 17 : 30;
    for (let turn = 1; turn < draws; turn++) await drawn(page).click();
    await expect(page.getByText('Last draw', { exact: true })).toBeVisible();
    await expect(discards(page)).toHaveCount(draws - 1);

    for (const [width, height] of [[360, 740], [360, 640], [740, 360], [640, 360], [1280, 720]] as const) {
      await page.setViewportSize({ width, height });
      // Every tile and call on the screen, with nothing on top of it.
      const hidden = () =>
        page.evaluate(
          () =>
            [...document.querySelectorAll('.river .tile, .holding .tile, .actions .button')].filter(
              (element) => {
                const box = element.getBoundingClientRect();
                const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
                return !top || !element.contains(top);
              },
            ).length,
        );
      await expect.poll(hidden, `${width}x${height}`).toBe(0);
      await fits(page);
    }

    // The last discard ends the hand.
    await drawn(page).click();
    await expect(title(page)).toHaveText('Out of draws');
  });
}

test('arrow keys move along the hand, and a held key discards only once', async ({ page }) => {
  await deal(page, { hand: '147m258p369s1p' });
  await drawn(page).focus();
  await page.keyboard.press('Home');
  await expect(hand(page).getByRole('button').first()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(hand(page).getByRole('button').nth(1)).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(discards(page)).toHaveCount(1);
});

const names = (page: Page) => page.locator('.tile__name');
const namesSwitch = (page: Page) => page.getByRole('switch', { name: 'Names on hover' });

test('with "Names on hover" off, hover and focus name nothing', async ({ page }) => {
  await page.goto('./?level=baby&seed=7');
  await expect(namesSwitch(page)).not.toBeChecked();
  const first = hand(page).getByRole('button').first();
  await first.hover();
  await expect(names(page)).toHaveCount(0);
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(names(page)).toHaveCount(0);
  // Screen readers have it all the same.
  await expect(first).toHaveAccessibleName(/^\(.+\) /);

  await page.getByText('Names', { exact: true }).click();
  await page.mouse.move(0, 0);
  await expect(names(page)).toHaveCount(0);
  await first.hover();
  await expect(names(page)).toHaveText((await first.getAttribute('aria-label'))!);
  await page.getByText('Names', { exact: true }).click();
  await first.hover();
  await expect(names(page)).toHaveCount(0);
});

test('the names switch lasts from hand to hand, as before', async ({ page }) => {
  await page.goto('./?level=baby&seed=7');
  await page.getByText('Names', { exact: true }).click();
  await page.getByRole('button', { name: 'Levels' }).click();
  await level(page, 'Junior').click();
  await expect(namesSwitch(page)).toBeChecked();
});

test('a name asked for stays on the screen', async ({ page }) => {
  await page.goto('./?level=baby&seed=7');
  await page.getByText('Names', { exact: true }).click();
  await hand(page).getByRole('button').first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  const tip = names(page);
  await expect(tip).toBeVisible();
  const box = (await tip.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('the guide lists the level’s yaku', async ({ page }) => {
  await page.goto('./?level=baby&seed=7');
  await page.getByRole('button', { name: 'Guide' }).click();
  const guide = page.getByRole('dialog', { name: 'Baby guide' });
  for (const yaku of ['Fully Concealed Hand', 'Riichi', 'All Simples']) {
    await expect(guide.getByRole('heading', { name: yaku })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
});

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('a long press names a tile without discarding it; a tap discards', async ({ page }) => {
    await deal(page, { hand: '147m258p369s1p', draws: '2m' });
    await page.getByText('Names', { exact: true }).click();
    const tile = drawn(page);
    const box = (await tile.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await expect(names(page)).toHaveText(name('2m'));
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(discards(page)).toHaveCount(0);

    await tile.tap();
    await expect(discards(page)).toHaveCount(1);
    await riichi(page).tap();
    await expect(message(page)).toContainText('Choose a discard');
  });

  test('with names off a long press does nothing, and never discards', async ({ page }) => {
    await deal(page, { hand: '147m258p369s1p', draws: '2m' });
    const box = (await drawn(page).boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    // Longer than a long press takes.
    await page.waitForTimeout(800);
    await expect(names(page)).toHaveCount(0);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(100);
    await expect(discards(page)).toHaveCount(0);
  });
});

test('a press lands while the tiles are still moving', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await deal(page, { hand: '147m258p369s1p' });
  const spot = (await drawn(page).boundingBox())!;
  // Held at the start of the deal, the drawn tile's picture is still at the wall.
  await page.evaluate(() =>
    document.getAnimations().forEach((flight) => {
      flight.pause();
      flight.currentTime = 0;
    }),
  );
  const onPicture = await drawn(page).evaluate((button) => {
    const place = button.getBoundingClientRect();
    const picture = button.firstElementChild!.getBoundingClientRect();
    const x = picture.x + picture.width / 2;
    const y = picture.y + picture.height / 2;
    return {
      away: x < place.left || x > place.right || y < place.top || y > place.bottom,
      // A press there is not one on any tile of the hand.
      taken: document.elementFromPoint(x, y)!.closest('button') !== null,
    };
  });
  expect(onPicture).toEqual({ away: true, taken: false });
  await page.evaluate(() => document.getAnimations().forEach((flight) => flight.play()));
  // Pressed far faster than a draw travels, always where the drawn tile belongs.
  for (let turn = 0; turn < 5; turn++) {
    await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  }
  await expect(discards(page)).toHaveCount(5);
  await expect(page.getByText('24 left', { exact: true })).toBeVisible();
});

test.describe('motion', () => {
  const moving = (page: Page) => page.evaluate(() => document.getAnimations().length);

  test('the uradora indicator is turned over in the result', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript((hook) => (window.tanyaoTest = hook), {
      deals: [{ hand: '234678s333p678m7p', draws: '1m7p' }],
    });
    await page.goto('./?level=junior&seed=1');
    await riichi(page).click();
    await drawn(page).click();
    await win(page).click();
    const turning = () =>
      page
        .getByRole('group', { name: 'Uradora indicators' })
        .evaluate((group) =>
          group.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName),
        );
    expect(await turning()).toEqual(expect.arrayContaining(['turn', 'uncover']));
    await expect.poll(turning).toEqual([]);
  });

  test('tiles travel, and come to rest', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await deal(page, { hand: '147m258p369s1p' });
    await expect.poll(() => moving(page)).toBe(0);
    await drawn(page).click();
    expect(await moving(page)).toBeGreaterThan(0);
    await expect.poll(() => moving(page)).toBe(0);
  });

  test('nothing moves when reduced motion is asked for', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await deal(page, { hand: '234678s33p77p', draws: '1m3p' });
    expect(await moving(page)).toBe(0);
    await riichi(page).click();
    await drawn(page).click();
    expect(await moving(page)).toBe(0);
    await win(page).click();
    await expect(title(page)).toBeVisible();
    expect(await moving(page)).toBe(0);
  });
});

/** Opens a hand of one of the levels with winds. */
async function dealWith(page: Page, level: 'riichi', fixed: FixedDeal) {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [fixed] });
  await page.goto(`./?level=${level}&seed=1`);
}

test('a seat wind Yakuhai, with both winds on the table', async ({ page }) => {
  await dealWith(page, 'riichi', { seat: 'south', hand: '222z123m456p789s5m', draws: '9p5m' });
  const wind = (label: string) =>
    page.getByRole('group', { name: `${label} wind`, exact: true }).getByRole('img');
  await expect(wind('Seat')).toHaveAccessibleName('(South) nan');
  await expect(wind('Prevalent')).toHaveAccessibleName('(East) ton');
  await expect(page.getByText('17 left', { exact: true })).toBeVisible();
  await fits(page);

  // Not on the first draw, which would be Chihou.
  await drawn(page).click();
  await win(page).click();
  const yaku = page.getByRole('table', { name: 'Yaku' });
  await expect(yaku.getByRole('row', { name: 'Seat Wind 1 han' })).toBeVisible();
  await expect(yaku).not.toContainText('Prevalent Wind');
  await fits(page);
});

test('Thirteen Orphans are laid out by family', async ({ page }) => {
  await dealWith(page, 'riichi', { seat: 'east', hand: '19m19p19s1234567z', draws: '7z' });
  await win(page).click();
  await expect(page.getByRole('table', { name: 'Yaku' })).toContainText('Thirteen Orphans');
  const reveal = page.getByRole('group', { name: 'Winning hand' });
  await expect(reveal.getByRole('img')).toHaveCount(14);
  await expect(reveal.getByRole('group', { name: 'Terminals' })).toBeVisible();
  await expect(reveal.getByRole('group', { name: 'Dragons, with the pair' })).toBeVisible();
  await fits(page);
});

test('the Kan choice follows "Names on hover"', async ({ page }) => {
  await dealWith(page, 'riichi', { hand: '1111z2222p567s9s9p', draws: '7z' });
  const kan = page.getByRole('button', { name: 'Kan', exact: true });
  await kan.click();
  const choice = page.getByRole('group', { name: 'Which Kan?' });
  const one = choice.getByRole('button', { name: `Kan of ${name('1z')}` });
  await one.hover();
  await expect(choice.locator('.tile__name')).toHaveCount(0);
  // The choice stays open while the switch is turned.
  await page.getByText('Names', { exact: true }).click();
  await one.hover();
  await expect(one.locator('.tile__name')).toHaveText(name('1z'));
  await choice.getByRole('button', { name: `Kan of ${name('1z')}` }).click();
  const dora = page.getByRole('group', { name: 'Dora indicators', exact: true });
  await expect(dora.getByRole('img')).toHaveCount(2);
  await fits(page);
});

// Seat South. A terminal triplet, a double-sided sequence and a wind pair.
const FU_HAND: FixedDeal = {
  seat: 'south',
  hand: '999m234p56s789s22z',
  draws: '1z3z4s',
  doraIndicators: '5m',
  uraIndicators: '5m',
};

const showFu = (page: Page) => page.getByRole('button', { name: 'Show fu', exact: true });
const working = (page: Page) => page.getByRole('region', { name: 'Fu and points' });
/** The share, and who pays how many. */
const paid = (page: Page) => working(page).locator('.points-paid > p');

/** Everything on the page, shown or only read out. */
const said = (page: Page) =>
  page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll('*')].flatMap((element) =>
        ['aria-label', 'aria-description', 'title', 'alt'].map((name) => element.getAttribute(name) ?? ''),
      ),
      document.body.textContent,
    ].join(' '),
  );

test.describe('fu in Riichi', () => {
  /** Wins the fu hand on its third draw. */
  async function winFuHand(page: Page) {
    await dealWith(page, 'riichi', FU_HAND);
    await drawn(page).click();
    await drawn(page).click();
    await win(page).click();
  }

  test('is worked out by the player, then listed with its reasons and who pays what', async ({ page }) => {
    await dealWith(page, 'riichi', FU_HAND);
    // Riichi on the second turn, so it is not Double Riichi.
    await drawn(page).click();
    await riichi(page).click();
    await drawn(page).click();
    await win(page).click();

    const yaku = page.getByRole('table', { name: 'Yaku' });
    await expect(yaku.getByRole('row', { name: 'Total 3 han' })).toBeVisible();
    await expect(showFu(page)).toBeVisible();
    await fits(page);
    await showFu(page).click();
    await expect(showFu(page)).toHaveCount(0);

    const fu = page.getByRole('table', { name: 'Fu' });
    // 20 + 2 for self-draw + 8 for the 9s + 2 for the seat wind pair = 32.
    await expect(fu.getByRole('row', { name: /^Base 20 fu$/ })).toBeVisible();
    await expect(fu.getByRole('row', { name: /^Self-draw 2 fu$/ })).toBeVisible();
    await expect(fu.getByRole('row', { name: /^Concealed triplet of 9s 8 fu$/ })).toBeVisible();
    await expect(fu.getByRole('row', { name: /^Seat wind pair 2 fu$/ })).toBeVisible();
    await expect(fu.getByRole('row', { name: /^32, rounded up 40 fu$/ })).toBeVisible();
    // Menzen Tsumo, Riichi and Ippatsu at 40 fu: 1280 four times.
    const steps = page.getByRole('list', { name: 'From fu and han to points' });
    await expect(steps.getByRole('listitem')).toHaveText([
      '40 fu doubled 5 times: a share of 1,280',
      'East pays 2 shares: 2,560, rounded up to 2,600',
      'Others pay 1 share: 1,280, rounded up to 1,300',
    ]);
    await expect(paid(page)).toHaveText([
      'A share of 1,280',
      'By Tsumo: 2 shares, 2,600, from East; 1 share, 1,300, from each of the others',
    ]);
    // The share leads, above how it came about.
    expect((await paid(page).last().boundingBox())!.y).toBeLessThan((await fu.boundingBox())!.y);
    await fits(page);
  });

  const tsumo = (east: string, others: string) =>
    `By Tsumo: 2 shares, ${east}, from East; 1 share, ${others}, from each of the others`;
  const HANDS: [what: string, fixed: FixedDeal, turns: number, share: string, pays: string][] = [
    ['below 5 han', FU_HAND, 2, '320', tsumo('700', '400')],
    // Chinitsu, Ittsu and Menzen Tsumo.
    ['at 5 han or more', { seat: 'south', hand: '1234567899m55m7m', draws: '1z8m' }, 1, '4,000', tsumo('8,000', '4,000')],
    ['a yakuman', { seat: 'south', hand: '19m19p19s1234567z', draws: '2m7z' }, 1, '8,000', tsumo('16,000', '8,000')],
    ['a yakuman as East', { seat: 'east', hand: '19m19p19s1234567z', draws: '2m7z' }, 1, '8,000', 'By Tsumo: 2 shares, 16,000, from each'],
  ];

  test('the button is the same on every win, and nothing gives the answer away', async ({ page }) => {
    const looks: string[] = [];
    for (const [what, fixed, turns, share, pays] of HANDS) {
      await test.step(what, async () => {
        await dealWith(page, 'riichi', fixed);
        for (let turn = 0; turn < turns; turn++) await drawn(page).click();
        await win(page).click();
        await expect(title(page)).toHaveText('Complete');
        looks.push(
          await showFu(page).evaluate((button) => {
            const { width, height } = button.getBoundingClientRect();
            const { color, backgroundColor, borderColor } = getComputedStyle(button);
            return [button.outerHTML, width, height, color, backgroundColor, borderColor].join(' ');
          }),
        );
        expect((await said(page)).replaceAll('Show fu', '')).not.toMatch(
          /\bfu\b|points|shares?\b|pays?\b|each|mangan|haneman|baiman|\d+ total|\d{3,}(?!%)/i,
        );
        await showFu(page).click();
        await expect(paid(page)).toHaveText([`A share of ${share}`, pays]);
        await expect(working(page)).not.toContainText(/worth|base points|total/i);
      });
    }
    expect(new Set(looks).size).toBe(1);
  });

  // 40 fu and 2 han, by South: a share of 640.
  for (const [by, fixed, pays] of [
    [
      'Tsumo',
      { seat: 'south', hand: '234m567p46s777z22z', draws: '1z5s' },
      'By Tsumo: 2 shares, 1,300, from East; 1 share, 700, from each of the others',
    ],
    [
      'Ron',
      { seat: 'south', hand: '234m567p46s777z99m', draws: '1z', opponents: '1z5s2z', doraIndicators: '1m' },
      'By Ron: 4 shares, 2,600, from North',
    ],
  ] as const) {
    test(`40 fu and 2 han by ${by} is a share of 640, hidden until asked for`, async ({ page }) => {
      await dealWith(page, 'riichi', fixed);
      await drawn(page).click();
      await win(page).click();
      await expect(showFu(page)).toBeVisible();
      expect(await said(page)).not.toMatch(/640|shares?\b/);
      await showFu(page).click();
      await expect(paid(page)).toHaveText(['A share of 640', pays]);
      await fits(page);
    });
  }

  test('by keyboard, focus goes to the answer', async ({ page }) => {
    await winFuHand(page);
    await showFu(page).focus();
    await page.keyboard.press('Enter');
    await expect(working(page)).toBeFocused();
    await expect(page.getByRole('table', { name: 'Fu' })).toBeVisible();
  });

  test('stays shown for its hand, and is hidden again in the next', async ({ page }) => {
    await winFuHand(page);
    await showFu(page).click();
    await page.getByRole('button', { name: 'Review' }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(working(page)).toBeVisible();

    await page.getByRole('button', { name: 'New hand' }).click();
    await drawn(page).click();
    await drawn(page).click();
    await win(page).click();
    await expect(showFu(page)).toBeVisible();
    await expect(working(page)).toHaveCount(0);
  });

  test('the working can be skipped at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await winFuHand(page);
    await showFu(page).click();
    const building = () =>
      page.locator('.working').evaluate((node) => node.getAnimations({ subtree: true }).length);
    expect(await building()).toBeGreaterThan(0);
    await page.keyboard.press('Shift');
    expect(await building()).toBe(0);
    await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0);
  });

  test('with reduced motion it appears complete', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await winFuHand(page);
    await showFu(page).click();
    await expect(page.getByRole('table', { name: 'Fu' })).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.getByRole('button', { name: 'Skip' })).toBeHidden();
  });

  test('the guide explains fu, and how to get a share', async ({ page }) => {
    await page.goto('./?level=riichi&seed=1');
    await page.getByRole('button', { name: 'Guide' }).click();
    const guide = page.getByRole('dialog', { name: 'Riichi guide' });
    await expect(guide.getByRole('heading', { name: 'Fu', exact: true })).toBeVisible();
    await expect(guide).toContainText('One share: up to 4 han, double the fu twice, then once per han, up to 2,000.');
    const limits = guide.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Limit', exact: true }) });
    await expect(limits.locator('xpath=preceding-sibling::p[1]')).toHaveText('From 5 han, ignore the fu:');
    await expect(limits.locator('tbody tr')).toHaveText([
      'Mangan, 5 han2,000',
      'Haneman, 6–7 han3,000',
      'Baiman, 8–10 han4,000',
      'Sanbaiman, 11–12 han6,000',
      'Yakuman, 13+ han8,000',
    ]);
    for (const rule of [
      'East pays two shares and the others one share each, four in all. When East wins, each of the three opponents pays two shares, six in all.',
      'Ron: the discarding player pays four shares. When East wins by ron, the discarding player pays six shares instead.',
      'Each payment (not share) is always rounded up to the next 100.',
      'So from a share of 960, South gets 2,000 from East and 1,000 from each of the others by tsumo, or 3,900 by ron.',
    ]) {
      await expect(guide.getByText(rule)).toHaveCount(1);
    }
    await expect(guide).not.toContainText(/worth \d|As East/);
    await fits(page);
  });

  test('the level it once had to itself is now Riichi', async ({ page }) => {
    const labels = () =>
      hand(page)
        .getByRole('button')
        .evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')));
    await page.goto('./?level=riichi&seed=123');
    const dealt = await labels();
    await page.goto('./?level=riichi-fu&seed=123');
    expect(await labels()).toEqual(dealt);
    expect(page.url()).toMatch(/\?level=riichi&seed=123$/);

    await page.evaluate(() => localStorage.setItem('tanyao.level', 'riichi-fu'));
    await page.goto('./');
    await expect(level(page, 'Riichi')).toHaveAttribute('aria-current', 'true');
  });
});

/** How many of the player's own tiles are off screen or under something else. */
const covered = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('.holding .tile')].filter((tile) => {
        const box = tile.querySelector('.tile__box')!.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !top || !tile.contains(top);
      }).length,
  );

const KANS: FixedDeal = { seat: 'south', hand: '1111z2222p5555s9m', draws: '7z', replacements: '3m4m5m' };

test.describe('small screens', () => {
  const phone = { width: 360, height: 740 };
  const onItsSide = { width: 740, height: 360 };

  for (const size of [phone, onItsSide]) {
    test(`the indicator is never called the dora itself at ${size.width} wide`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('./?level=riichi&seed=4');
      await expect(page.getByText('Dora >', { exact: true })).toBeVisible();
      await fits(page);
    });
  }

  test('a Kan can be chosen by pressing it, on a phone on its side', async ({ page }) => {
    await page.setViewportSize(onItsSide);
    await dealWith(page, 'riichi', KANS);
    await page.getByRole('button', { name: 'Kan', exact: true }).click();
    await page.getByRole('button', { name: `Kan of ${name('2p')}` }).click();
    await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(1);
  });

  test('with several Kans, nothing covers the hand or the Kans', async ({ page }) => {
    await page.setViewportSize(phone);
    await dealWith(page, 'riichi', KANS);
    const kan = page.getByRole('button', { name: 'Kan', exact: true });
    const choice = page.getByRole('group', { name: 'Which Kan?' });
    for (const count of [1, 2, 3]) {
      await kan.click();
      if (count < 3) {
        await expect.poll(() => covered(page)).toBe(0);
        await choice.getByRole('button', { name: /^Kan of/ }).first().click();
      }
      await expect(page.getByRole('group', { name: 'Closed Kan' })).toHaveCount(count);
      await expect.poll(() => covered(page)).toBe(0);
    }
  });

  test('the fu build-up is followed down the page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize(phone);
    await dealWith(page, 'riichi', FU_HAND);
    await drawn(page).click();
    await drawn(page).click();
    await win(page).click();
    await showFu(page).click();
    await expect(page.locator('.working__steps li').last()).toBeInViewport({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Review' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'New hand' })).toBeInViewport();
    // Left alone to its end, the working has nothing left to skip.
    await page
      .locator('.working')
      .evaluate((node) =>
        Promise.allSettled(node.getAnimations({ subtree: true }).map((one) => one.finished)),
      );
    await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0);
    await expect(page.locator('.working .points-paid')).toBeInViewport({ ratio: 1 });
  });

  /** So much fu that its working is longer than any of the screens. */
  const LONG_FU: FixedDeal = {
    seat: 'south',
    hand: '111m999p222s55z57s',
    draws: '1z6s',
    doraIndicators: '5m',
    uraIndicators: '5m',
  };

  for (const size of [{ width: 1280, height: 800 }, phone, onItsSide, { width: 568, height: 320 }]) {
    for (const [what, fixed, turns] of [['a long', LONG_FU, 1], ['an ordinary', FU_HAND, 2]] as const) {
      test(`the points of ${what} working stay in view at ${size.width}x${size.height}`, async ({ page }) => {
        await page.setViewportSize(size);
        for (const reducedMotion of ['no-preference', 'reduce'] as const) {
          await page.emulateMedia({ reducedMotion });
          await dealWith(page, 'riichi', fixed);
          for (let turn = 0; turn < turns; turn++) await drawn(page).click();
          await win(page).click();
          await showFu(page).click();
          await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0, { timeout: 10_000 });
          // A smooth scroll can outlast the last line.
          await page.evaluate(async () => {
            for (let at = -1; at !== window.scrollY; ) {
              at = window.scrollY;
              await new Promise((done) => setTimeout(done, 150));
            }
          });
          const points = (await page.locator('.working .points-paid').boundingBox())!;
          expect(points.y, reducedMotion).toBeGreaterThanOrEqual(0);
          expect(points.y + points.height, reducedMotion).toBeLessThanOrEqual(size.height);
        }
      });
    }
  }
});

test('a double press on "New hand" discards nothing from the new hand', async ({ page }) => {
  await deal(page, { hand: '345p666s789s9p', draws: '9p' });
  // Where the drawn tile will be in the new hand.
  const spot = (await drawn(page).boundingBox())!;
  await win(page).click();
  const again = page.getByRole('button', { name: 'New hand' });
  await again.evaluate(
    (button, box) =>
      Object.assign(button.style, {
        position: 'fixed',
        left: `${box.x}px`,
        top: `${box.y}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        padding: '0',
      }),
    spot,
  );
  await page.mouse.dblclick(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await expect(hand(page).getByRole('button')).toHaveCount(11);
  await expect(discards(page)).toHaveCount(0);
  // A press of its own still discards.
  await drawn(page).click();
  await expect(discards(page)).toHaveCount(1);
});

test('text is set in BIZ UDPGothic, served with the app', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => request.resourceType() === 'font' && fonts.push(request.url()));
  await page.goto('./');
  expect(
    await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family);
    }),
  ).toEqual([expect.stringContaining('BIZ UDPGothic')]);
  expect(fonts).toEqual([expect.stringMatching(/^http:\/\/localhost:4173\/.*biz-udpgothic-latin-400/)]);
});

// Its en dash is so thin that hinting can round it away to a gap: "6 7 han".
async function expectDashDrawn(page: Page, cell: Locator) {
  await cell.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const clip = await cell.evaluate((node) => {
    const text = [...node.childNodes].find((child) => child.textContent!.includes('–'))!;
    const at = text.textContent!.indexOf('–');
    const range = document.createRange();
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    const { x, y, width, height } = range.getBoundingClientRect();
    // Inset, to leave the digits on either side out.
    return { x: x + 2, y, width: width - 4, height };
  });
  const shot = await page.screenshot({ clip });
  // How far the lightest pixel stands out from the darkest.
  const contrast = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const greens = data.filter((_, index) => index % 4 === 1);
    return Math.max(...greens) - Math.min(...greens);
  }, `data:image/png;base64,${shot.toString('base64')}`);
  expect(contrast).toBeGreaterThan(60);
}

test('a dash in a range of han is drawn', async ({ page }) => {
  await page.goto('./?level=baby&seed=1');
  await page.getByRole('button', { name: 'Guide', exact: true }).click();
  // The in-game guide has the table of shares with every range.
  await expectDashDrawn(page, page.getByRole('rowheader', { name: '6–7', exact: true }));
});

test('a dash in a range in the words of a guide is drawn', async ({ page }) => {
  await page.goto('./baby');
  await expectDashDrawn(page, page.getByText('Use only the three suits: 1–9 of dots'));
});
