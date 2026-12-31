/** The Riichi chapter: winds, seats, the wall and the deal, Kan, the yaku Riichi adds, and a whole game. */
import { expect, test, type Page } from '@playwright/test';
import { expectDoraUnder, expectNoIndicator } from './dora';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const section = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true, level: 2 }) });
const PATHS = ['/riichi', '/riichi/kan', '/riichi/yaku', '/riichi/game'];
const down = { name: 'face-down tile' } as const;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('winds: interactive dora order', async ({ page }) => {
  await page.goto('/riichi');
  const dora = section(page, 'Wind order');
  const order = dora.getByRole('group', { name: 'Winds', exact: true }).getByRole('button');
  const names = ['(East) ton', '(South) nan', '(West) shaa', '(North) pei'];
  expect(await order.evaluateAll((all) => all.map((tile) => tile.getAttribute('aria-label')))).toEqual(names);
  await expectNoIndicator(dora);
  for (const [at, name] of names.entries()) {
    await order.nth(at).click();
    await expect(dora.locator('.tile--button[aria-pressed]')).toHaveAccessibleName(name);
    await expect(dora).toContainText(`Indicator ${name}, dora ${names[(at + 1) % 4]}`);
    await expectDoraUnder(dora, (at + 1) % 4);
  }
  await button(page, 'Levels').click();
  await button(page, 'Playing Riichi').click();
  await expectNoIndicator(dora);
});

test('seats: laid out with South on East\'s right, West opposite, North on East\'s left', async ({ page }) => {
  await page.goto('/riichi');
  const seats = section(page, 'Seats');
  const middle = async (name: string) => {
    const box = (await seats.getByRole('listitem').filter({ hasText: name }).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const [east, south, west, north] = [await middle('East'), await middle('South'), await middle('West'), await middle('North')];
  expect(south.x).toBeGreaterThan(east.x);
  expect(north.x).toBeLessThan(east.x);
  expect(west.y).toBeLessThan(south.y);
  expect(east.y).toBeGreaterThan(south.y);
});

const diagram = (page: Page) => page.locator('.wall-diagram');
const control = (page: Page, name: string) => diagram(page).getByRole('button', { name, exact: true });
const picture = (page: Page) => diagram(page).getByRole('img');
/** What a reader can see of the steps. */
const steps = (page: Page) =>
  page
    .locator('.wall-diagram__steps li, .call-diagram__steps li')
    .evaluateAll((all) =>
      all.filter((step) => getComputedStyle(step).visibility === 'visible').map((step) => step.textContent),
    );
const STEPS_OF_10 = [
  'East rolls two dice for a total of 10.',
  'Count 10 sides to the right starting with East as 1. The starting point is South.',
  "From South's own right, count 10 stacks. Break the wall there.",
  'The 7 stacks before the break are the dead wall. Note the third stack: this will be turned up after the deal to become the dora indicator.',
  'East takes 4 tiles from the first 2 stacks, then South, West and North. Go round 3 times.',
  'From the next set of 4, each player takes one tile each, East first.',
  'East takes one more as their first draw. Now turn up the third stack of the dead wall: the dora indicator.',
];

test("it opens on East's roll of 10, the wall untouched, and does so again", async ({ page }) => {
  const atStart = async () => {
    await expect(picture(page)).toHaveAccessibleName('The wall from above. A roll of 10.');
    await expect(picture(page).locator('.wall-map__break, .wall-map__stack--dead, .wall-map__take')).toHaveCount(0);
    await expect(control(page, 'Back')).toHaveAttribute('aria-disabled', 'true');
    await expect(control(page, 'Replay')).toHaveCount(0);
    expect(await steps(page)).toEqual(STEPS_OF_10.slice(0, 1));
  };
  await page.goto('/riichi');
  await atStart();
  await control(page, 'Next').click();
  await expect(picture(page).locator('.wall-map__ring--side')).toHaveCount(1);
  await button(page, 'Levels').click();
  await button(page, 'Playing Riichi').click();
  await atStart();
});

test('the wall goes forward and back a step at a time', async ({ page, hasTouch }) => {
  const press = (name: string) => (hasTouch ? control(page, name).tap() : control(page, name).click());
  await page.goto('/riichi');
  const map = picture(page);
  const takes = map.locator('.wall-map__take');
  /** The dora indicator's stack is marked, and not turned up yet. */
  const faceDown = async () => {
    await expect(map.locator('.wall-map__stack--dead')).toHaveCount(7);
    await expect(map.locator('.wall-map__stack--shown')).toHaveCount(0);
    await expect(map.locator('.wall-map__mark')).toHaveCount(1);
    await expect(map).toHaveAccessibleName(/Dora indicator still face down/);
  };
  const states = [
    async () => {
      await expect(map.locator('.wall-map__pip')).toHaveCount(10);
      await expect(map.locator('.wall-map__break, .wall-map__stack--dead, .wall-map__take')).toHaveCount(0);
    },
    async () => {
      for (const counted of ['East1 · 5 · 9', 'South2 · 6 · 10', 'West3 · 7', 'North4 · 8']) {
        await expect(map).toContainText(counted);
      }
      await expect(map.locator('.wall-map__ring--side')).toHaveCount(1);
    },
    async () => {
      await expect(map).toContainText('break');
      await expect(map).not.toContainText('dead wall');
    },
    async () => {
      await expect(map).toContainText('dead wall');
      await faceDown();
      await expect(takes).toHaveCount(0);
    },
    async () => {
      // The fourth take goes round the corner, and is marked on both sides.
      await expect(takes).toHaveText(['E', 'S', 'W', 'NN', 'E', 'S', 'W', 'N', 'E', 'S', 'W', 'N']);
      await expect(map.getByText('12 tiles')).toHaveCount(4);
      await faceDown();
    },
    async () => {
      await expect(map.locator('.wall-map__take--new')).toHaveText(['E', 'S', 'W', 'N']);
      await expect(map.getByText('13 tiles')).toHaveCount(4);
      await faceDown();
    },
    async () => {
      await expect(map.locator('.wall-map__take--new')).toHaveText(['E']);
      await expect(map).toContainText('East14 tiles');
      await expect(map.getByText('13 tiles')).toHaveCount(3);
      await expect(map.locator('.wall-map__stack--shown')).toHaveCount(1);
      await expect(map.locator('.wall-map__mark')).toHaveCount(0);
    },
  ];
  for (const [at, state] of states.entries()) {
    if (at > 0) await press('Next');
    await state();
    expect(await steps(page)).toEqual(STEPS_OF_10.slice(0, at + 1));
  }
  for (const [at, state] of [...states.entries()].reverse().slice(1)) {
    await press('Back');
    await state();
    expect(await steps(page)).toHaveLength(at + 1);
  }
  // Nothing comes before the roll.
  await expect(control(page, 'Back')).toHaveAttribute('aria-disabled', 'true');
  await control(page, 'Back').press('Enter');
  await states[0]!();
});

test('rolled again, every total is shown on its side, its words clear of each other', async ({ page }) => {
  test.slow();
  // The same dice every time the test runs.
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await page.goto('/riichi');
  const seen = new Set<number>();
  for (let rolls = 0; seen.size < 11; rolls++) {
    expect(rolls).toBeLessThan(200);
    await control(page, 'Roll again').click();
    expect(await steps(page)).toHaveLength(1);
    const total = Number((await steps(page))[0]!.match(/\d+/)![0]);
    expect(await picture(page).locator('.wall-map__pip').count()).toBe(total);
    if (seen.has(total)) continue;
    seen.add(total);

    const side = ['East', 'South', 'West', 'North'][(total - 1) % 4]!;
    for (let step = 1; step < 7; step++) {
      await control(page, 'Next').click();
      const { overlaps, outside } = await picture(page).evaluate((svg) => {
        const names = [...svg.querySelectorAll('text')].filter((text) => !text.closest('.wall-map__take'));
        // By line: a name over a longer count leaves room beside it.
        const boxes = names
          .flatMap((text) => {
            const range = document.createRange();
            return [...text.childNodes].map((line) => {
              range.selectNodeContents(line);
              return { words: line.textContent!, box: range.getBoundingClientRect() };
            });
          })
          .concat([...svg.querySelectorAll('.wall-map__die')].map((die) => ({ words: 'die', box: die.getBoundingClientRect() })));
        const frame = svg.getBoundingClientRect();
        const overlaps: string[] = [];
        for (const [at, a] of boxes.entries()) {
          for (const b of boxes.slice(at + 1)) {
            // Lines are a little taller than their letters.
            const over = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 3;
            if (over && a.box.left < b.box.right && b.box.left < a.box.right) overlaps.push(`${a.words} / ${b.words}`);
          }
        }
        const outside = boxes.filter(({ box }) => box.left < frame.left || box.right > frame.right);
        return { overlaps, outside: outside.map(({ words }) => words) };
      });
      expect(overlaps, `${total}, step ${step}`).toEqual([]);
      expect(outside, `${total}, step ${step}`).toEqual([]);
    }
    await expect(picture(page)).toHaveAccessibleName(new RegExp(`Broken on ${side}'s side after ${total} stacks`));
    const onSide = Math.min(total, 7);
    await expect(picture(page)).toHaveAccessibleName(new RegExp(`Dead wall: .*\\b${onSide} stacks? on ${side}'s side`));
  }
});

const kanDiagram = (page: Page) => page.locator('.call-diagram');
const choice = (page: Page, name: string) => kanDiagram(page).getByRole('button', { name, exact: true });
const seat = (page: Page, name: string) => kanDiagram(page).getByRole('group', { name, exact: true });
/** Each place along the called group: how many tiles lie sideways there, one beyond the other. */
const places = (page: Page) =>
  kanDiagram(page)
    .locator('.called-group')
    .evaluate((group) =>
      [...group.children].map(
        (place) => place.querySelectorAll('.tile--sideways').length + Number(place.matches('.tile--sideways')),
      ),
    );
/** The dead wall: which stacks show an indicator, which have lost their top tile, and how many tiles it holds. */
const deadWall = (page: Page) =>
  kanDiagram(page)
    .getByRole('list', { name: 'Dead wall, from the break' })
    .evaluate((list) => {
      const stacks = [...list.children];
      const at = (selector: string) => stacks.flatMap((stack, index) => (stack.querySelector(selector) ? [index + 1] : []));
      return { shown: at('.tile--face'), taken: at('.call-table__gap'), tiles: list.querySelectorAll('.tile').length };
    });

test('it opens on the fourth tile, before the Kan, and does so again', async ({ page }) => {
  const atStart = async () => {
    await expect(choice(page, 'Open')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice(page, 'Across')).toHaveAttribute('aria-pressed', 'true');
    await expect(seat(page, 'Across').getByRole('img', { name: /newest/ })).toBeVisible();
    await expect(kanDiagram(page).locator('.called-group')).toHaveCount(0);
    expect(await deadWall(page)).toEqual({ shown: [3], taken: [], tiles: 14 });
    expect(await steps(page)).toEqual(['You have a triplet in your hand and Across discards the fourth tile.']);
    await expect(choice(page, 'Replay')).toHaveCount(0);
  };
  await page.goto('/riichi/kan');
  await expect(page.locator('main')).toContainText('This app has only closed kan.');
  await atStart();
  await choice(page, 'Next').click();
  await expect(kanDiagram(page).locator('.called-group')).toHaveCount(1);
  await button(page, 'Levels').click();
  await button(page, 'Kan').click();
  await atStart();
});

for (const { kan, from, laid, hand } of [
  { kan: 'Closed', from: null, laid: null, hand: 'Your hand stays closed.' },
  { kan: 'Open', from: 'Left', laid: [1, 0, 0, 0], hand: 'Your hand is now open.' },
  { kan: 'Open', from: 'Across', laid: [0, 1, 0, 0], hand: 'Your hand is now open.' },
  { kan: 'Open', from: 'Right', laid: [0, 0, 0, 1], hand: 'Your hand is now open.' },
  { kan: 'Added', from: 'Left', laid: [2, 0, 0], hand: 'Your hand was already open.' },
  { kan: 'Added', from: 'Across', laid: [0, 2, 0], hand: 'Your hand was already open.' },
  { kan: 'Added', from: 'Right', laid: [0, 0, 2], hand: 'Your hand was already open.' },
]) {
  test(`${kan} Kan${from ? ` from ${from}` : ''}, step by step`, async ({ page, hasTouch }) => {
    const press = (name: string) => (hasTouch ? choice(page, name).tap() : choice(page, name).click());
    const mine = seat(page, 'Your hand').getByRole('img');
    const drawn = seat(page, 'Your hand').getByRole('img', { name: /just drawn/ });
    await page.goto('/riichi/kan');
    await press(kan);
    if (from) await press(from);
    else await expect(kanDiagram(page).getByRole('group', { name: 'From', exact: true })).toHaveCount(0);
    const height = (await kanDiagram(page).boundingBox())!.height;
    await expect(mine).toHaveCount(kan === 'Open' ? 13 : 14);
    await expect(drawn).toHaveCount(kan === 'Open' ? 0 : 1);
    if (kan === 'Open') await expect(seat(page, from!).getByRole('img', { name: /newest/ })).toBeVisible();
    expect(await deadWall(page)).toEqual({ shown: [3], taken: [], tiles: 14 });
    expect(await steps(page)).toHaveLength(1);

    await press('Next');
    await expect(mine).toHaveCount(14);
    await expect(drawn).toHaveCount(0);
    if (laid) expect(await places(page)).toEqual(laid);
    else {
      const four = seat(page, 'Closed Kan').getByRole('img');
      await expect(four).toHaveCount(4);
      for (const at of [1, 2]) await expect(four.nth(at)).toHaveAccessibleName(down.name);
    }
    expect((await steps(page)).at(-1)).toContain(hand);
    expect((await deadWall(page)).shown).toEqual([3]);

    if (kan === 'Closed') {
      await press('Next');
      expect(await deadWall(page)).toEqual({ shown: [3, 4], taken: [], tiles: 14 });
    }
    const shown = kan === 'Closed' ? [3, 4] : [3];

    await press('Next');
    await expect(drawn).toHaveAccessibleName('(3) san-sou, just drawn');
    await expect(mine).toHaveCount(15);
    expect(await deadWall(page)).toEqual({ shown, taken: [1], tiles: 14 });
    await expect(seat(page, 'Last of the wall').getByRole('img')).toHaveCount(1);

    await press('Next');
    await expect(mine).toHaveCount(14);
    await expect(seat(page, 'You').getByRole('img').last()).toHaveAccessibleName('(North) pei, newest');
    expect((await deadWall(page)).shown).toEqual(shown);

    if (kan !== 'Closed') {
      await press('Next');
      expect((await deadWall(page)).shown).toEqual([3, 4]);
    }
    expect(await steps(page)).toHaveLength(5);
    expect((await kanDiagram(page).boundingBox())!.height).toBe(height);
    await press('Replay');
    expect((await deadWall(page)).shown).toEqual([3]);
  });
}

test('the replacement tile travels from the dead wall and turns over', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/riichi/kan');
  await choice(page, 'Next').click();
  const wall = kanDiagram(page).getByRole('list', { name: 'Dead wall, from the break' });
  const before = (await wall.locator('.tile__box').first().boundingBox())!;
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
  const box = seat(page, 'Your hand').locator('.tile--drawn .tile__box');
  const start = (await box.boundingBox())!;
  expect(start.x + start.width / 2).toBeCloseTo(before.x + before.width / 2, 0);
  expect(start.y + start.height / 2).toBeCloseTo(before.y + before.height / 2, 0);
  expect(await box.locator('.tile__body').evaluate((body) => body.getAnimations({ subtree: true }).length)).toBe(2);
});

for (const width of [360, 1280]) {
  test(`every called group stands on one line, an added tile beyond it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/riichi/kan');
    const check = async (count: number) => {
      const groups = await page.locator('main .group:has(.tile--sideways)').evaluateAll((all) =>
        all.map((group) => {
          // The added tile is the first of the two stacked; every other tile is the Pon or Kan as called.
          const added = group.querySelector('.added-kan > :first-child .tile__box');
          // The boxes are what is seen: a stretched tile reaches further than its picture.
          const bottoms = [...group.querySelectorAll('.tile__box')]
            .filter((tile) => tile !== added)
            .map((tile) => tile.getBoundingClientRect().bottom);
          const taken = group.querySelector('.added-kan > :last-child .tile__box');
          return {
            apart: Math.max(...bottoms) - Math.min(...bottoms),
            beyond: !added || added.getBoundingClientRect().bottom <= taken!.getBoundingClientRect().top + 1,
          };
        }),
      );
      expect(groups).toHaveLength(count);
      for (const { apart, beyond } of groups) {
        expect(apart).toBeLessThanOrEqual(1);
        expect(beyond).toBe(true);
      }
    };
    // The one robbed: the diagram has none yet.
    await check(1);
    for (const kan of ['Closed', 'Open', 'Added']) {
      await choice(page, kan).click();
      for (let step = 0; step < 5; step++) {
        // Nothing runs out of the diagram, and the whole hand stands on one line.
        const { past, uneven } = await kanDiagram(page).evaluate((root) => {
          const right = root.getBoundingClientRect().right;
          const bottoms = [...root.querySelectorAll('.call-table__hand .tile__box')].map((t) => t.getBoundingClientRect());
          const line = Math.max(...bottoms.map(({ bottom }) => bottom));
          return {
            past: [...root.querySelectorAll('*')].filter((each) => each.getBoundingClientRect().right > right + 0.5).length,
            uneven: bottoms.filter(({ bottom }) => line - bottom > 1).length,
          };
        });
        expect(past, `${kan} ${step}`).toBe(0);
        expect(uneven, `${kan} ${step}`).toBe(kan === 'Added' && step > 0 ? 1 : 0);
        if (step < 4) await choice(page, 'Next').click();
      }
    }
    // And the one in the diagram.
    await check(2);
  });
}

for (const [width, height] of [[360, 740], [1280, 720]] as const) {
  test(`the chapter fits at ${width}x${height}, each hand in one row, the pictures readable`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^Next / })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      // Nothing runs past the column of text.
      const past = await page.locator('main.basics').evaluate((main) => {
        const column = main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight);
        return [...main.querySelectorAll('*')]
          .filter((each) => each.getBoundingClientRect().right > column + 0.5)
          .map((each) => `${each.tagName} ${each.textContent}`);
      });
      expect(past, path).toEqual([]);
      const rows = await page
        .locator('.hand-row')
        .evaluateAll((all) =>
          all.map((row) => new Set([...row.querySelectorAll('.tile')].map((t) => t.getBoundingClientRect().bottom)).size),
        );
      expect(rows.every((count) => count === 1), path).toBe(true);
    }
    await page.goto('/riichi');
    // The words in the pictures are no smaller than the small labels elsewhere.
    const words = await page
      .locator('.wall-map text')
      .evaluateAll((all) => Math.min(...all.map((text) => text.getBoundingClientRect().height)));
    expect(words).toBeGreaterThanOrEqual(13);
  });
}

test('by keyboard from the road to a first hand, with no stop on a picture', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Playing Riichi').press('Enter');
  await expect(page.getByRole('heading', { name: 'Playing Riichi', level: 1 })).toBeFocused();
  // The winds are one stop, and the wall can be worked on the way and keeps the focus.
  await page.keyboard.press('Tab');
  await expect(button(page, '(East) ton')).toBeFocused();
  for (const name of ['Back', 'Next']) {
    await page.keyboard.press('Tab');
    await expect(control(page, name)).toBeFocused();
  }
  for (let step = 1; step < 7; step++) {
    await expect(control(page, 'Next')).toBeFocused();
    await page.keyboard.press('Space');
  }
  await expect(control(page, 'Replay')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(control(page, 'Roll again')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Kan')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Kan', level: 1 })).toBeFocused();
  // The diagram can be worked on the way, and keeps the focus.
  for (const name of ['Closed', 'Open', 'Added', 'Left', 'Across', 'Right', 'Next']) {
    await page.keyboard.press('Tab');
    await expect(choice(page, name)).toBeFocused();
  }
  for (let step = 0; step < 4; step++) {
    await expect(choice(page, 'Next')).toBeFocused();
    await page.keyboard.press('Space');
  }
  await expect(choice(page, 'Replay')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next Riichi yaku')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Riichi yaku', level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Counting fu' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next A whole game')).toBeFocused();
});

test('by touch', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs a touch screen');
  await page.goto('./');
  await button(page, 'Playing Riichi').tap();
  await button(page, 'Next Kan').tap();
  await expect(page.getByRole('heading', { name: 'Kan', level: 1 })).toBeVisible();
  // A second tap in the same place at once would count as a double press.
  await button(page, 'Levels').tap();
  await button(page, 'Kan').tap();
  await button(page, 'Next Riichi yaku').tap();
  await expect(page.getByRole('heading', { name: 'Riichi yaku', level: 1 })).toBeVisible();
});

const payments = (page: Page) => page.locator('.fu-pay');
const number = (page: Page, name: string) => payments(page).getByRole('combobox', { name, exact: true });
const press = (page: Page, name: string) => payments(page).getByRole('button', { name, exact: true });
const numbers = (page: Page) =>
  Promise.all(['Fu', 'Han', 'Counters'].map((name) => number(page, name).locator('option:checked').innerText()));
/** What each player's place says, line by line. */
const paidBy = async (page: Page) =>
  Object.fromEntries(
    await payments(page)
      .locator('.pay-table__seat')
      .evaluateAll((all) =>
        all.map((one) => [
          one.getAttribute('aria-label')!,
          [...one.children].map((line) => line.textContent.trim()).filter(Boolean).join(': '),
        ]),
      ),
  );
const UNPAID_EXAMPLE = { North: 'North', East: 'East', West: 'West', You: 'You win as South: Share: 960' };
const PAID_EXAMPLE = {
  North: 'North: 1 share: −1,000 −200',
  East: 'East: 2 shares: −2,000 −200',
  West: 'West: 1 share: −1,000 −200',
  You: 'You win as South: Share: 960: +4,000 +600 for counters',
};

test('who pays what: an example Tsumo with counters is shown, nobody having paid', async ({ page }) => {
  await page.goto('/riichi/game');
  expect(await numbers(page)).toEqual(['30', '3', '2']);
  await expect(payments(page).locator('[aria-pressed="true"]')).toHaveText(['Tsumo', 'South']);
  expect(await paidBy(page)).toEqual(UNPAID_EXAMPLE);
  await expect(press(page, 'Replay')).toHaveCount(0);
  await press(page, 'Next').click();
  expect(await paidBy(page)).toEqual(PAID_EXAMPLE);
});

for (const { name, pick, by, winner, unpaid, paid } of [
  {
    name: 'a Ron, without counters',
    pick: { Fu: '40', Han: '2', Counters: '0' },
    by: 'Ron',
    winner: 'South',
    unpaid: { North: 'North discards', East: 'East', West: 'West', You: 'You win as South: Share: 640' },
    paid: { North: 'North discards: 4 shares: −2,600', East: 'East: 0', West: 'West: 0', You: 'You win as South: Share: 640: +2,600' },
  },
  {
    name: 'the most there is to show, a Ron by East',
    pick: { Han: '13+', Counters: '9' },
    by: 'Ron',
    winner: 'East',
    unpaid: { West: 'West discards', North: 'North', South: 'South', You: 'You win as East: Share: 8,000' },
    paid: {
      West: 'West discards: 6 shares: −48,000 −2,700',
      North: 'North: 0',
      South: 'South: 0',
      You: 'You win as East: Share: 8,000: +48,000 +2,700 for counters',
    },
  },
  {
    name: 'a Tsumo by East, with a counter',
    pick: { Han: '13+', Counters: '1' },
    by: 'Tsumo',
    winner: 'East',
    unpaid: { West: 'West', North: 'North', South: 'South', You: 'You win as East: Share: 8,000' },
    paid: {
      West: 'West: 2 shares: −16,000 −100',
      North: 'North: 2 shares: −16,000 −100',
      South: 'South: 2 shares: −16,000 −100',
      You: 'You win as East: Share: 8,000: +48,000 +300 for counters',
    },
  },
]) {
  test(`who pays what: ${name}, the share first and then the payments`, async ({ page, hasTouch }) => {
    const push = (button: string) => (hasTouch ? press(page, button).tap() : press(page, button).click());
    await page.goto('/riichi/game');
    const height = (await payments(page).boundingBox())!.height;
    for (const [label, option] of Object.entries(pick)) await number(page, label).selectOption({ label: option });
    await push(by);
    await push(winner);
    expect(await paidBy(page)).toEqual(unpaid);
    await push('Next');
    expect(await paidBy(page)).toEqual(paid);

    // Nothing moves, runs out of the column or is under the button.
    const box = (await payments(page).boundingBox())!;
    expect(box.height).toBe(height);
    const step = (await press(page, 'Replay').boundingBox())!;
    const pieces = await payments(page)
      .locator('select, button, .pay-table span')
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
    for (const { left, right } of pieces) {
      expect(left).toBeGreaterThanOrEqual(box.x);
      expect(right).toBeLessThanOrEqual(box.x + box.width);
    }
    const across = await payments(page)
      .locator('.pay-table__seat--across > span')
      .evaluateAll((all) => Math.max(...all.map((one) => one.getBoundingClientRect().right)));
    expect(across).toBeLessThan(step.x);

    await push('Replay');
    expect(await paidBy(page)).toEqual(unpaid);
  });
}

test('who pays what: fu and han that cannot occur together are not offered', async ({ page }) => {
  await page.goto('/riichi/game');
  const offered = (name: string) => number(page, name).locator('option').allInnerTexts();
  expect(await offered('Fu')).toEqual(['20', '25', '30', '40', '50', '60', '70']);
  await number(page, 'Fu').selectOption('20');
  expect(await offered('Han')).toEqual(['2', '3', '4', '5', '6-7', '8-10', '11-12', '13+']);
  // No Ron has 20 fu.
  await press(page, 'Ron').click();
  expect(await numbers(page)).toEqual(['30', '3', '2']);
  expect(await offered('Fu')).not.toContain('20');
  await number(page, 'Fu').selectOption('25');
  await number(page, 'Han').selectOption('2');
  // By Tsumo, Seven Pairs has 3.
  await press(page, 'Tsumo').click();
  expect(await numbers(page)).toEqual(['30', '2', '2']);
  await number(page, 'Han').selectOption('1');
  expect(await offered('Fu')).toEqual(['30', '40', '50', '60', '70']);

  await number(page, 'Han').selectOption('5');
  await expect(number(page, 'Fu')).toBeDisabled();
  expect(await numbers(page)).toEqual(['Any', '5', '2']);
  await number(page, 'Han').selectOption('4');
  await expect(number(page, 'Fu')).toBeEnabled();
  expect(await numbers(page)).toEqual(['30', '4', '2']);
});

for (const [what, picks] of [
  ['fu, han and counters', { Fu: '40', Han: '1', Counters: '9' }],
  ['han that leave fu out', { Fu: '20', Han: '13', Counters: '0' }],
] as const) {
  test(`who pays what: after leaving and coming back, the choices and payments agree: ${what}`, async ({ page }) => {
    const pick = async () => {
      for (const [name, value] of Object.entries(picks)) await number(page, name).selectOption(value);
      expect((await paidBy(page)).You).not.toContain('Share: 960');
    };
    const opensAgain = async () => {
      await expect(payments(page)).toBeVisible();
      // A browser puts old values back only once the page has loaded.
      await page.waitForLoadState('load');
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
      await expect(number(page, 'Fu')).toBeEnabled();
      expect(await numbers(page)).toEqual(['30', '3', '2']);
      expect(await paidBy(page)).toEqual(UNPAID_EXAMPLE);
    };
    await page.goto('/credits');
    await page.goto('/riichi/game');

    // The document is left each time: for a page after it, then for the one before.
    await pick();
    await page.goto('/fu');
    await page.goBack();
    await opensAgain();
    await pick();
    await page.goBack();
    await page.goForward();
    await opensAgain();
    await pick();
    await page.reload();
    await opensAgain();

    // Within the app the document stays.
    await pick();
    await button(page, 'Levels').click();
    await button(page, 'A whole game').click();
    await opensAgain();
    await pick();
    await button(page, 'Levels').click();
    await expect(button(page, 'A whole game')).toBeVisible();
    await page.goForward();
    await opensAgain();
    await pick();
    await button(page, 'Next Hand builder: Riichi').click();
    await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
    // Play took the page's place, so Back is the road.
    await page.goBack();
    await button(page, 'A whole game').click();
    await opensAgain();
  });
}

test('who pays what: by keyboard, which keeps its place', async ({ page }) => {
  await page.goto('/riichi/game');
  await number(page, 'Fu').focus();
  await page.keyboard.press('ArrowDown');
  await expect(number(page, 'Fu')).toHaveValue('40');
  await page.keyboard.press('Tab');
  await expect(number(page, 'Han')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(number(page, 'Han')).toHaveValue('5');
  await expect(number(page, 'Han')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(number(page, 'Counters')).toBeFocused();
  for (const name of ['Tsumo', 'Ron', 'South', 'East', 'Next']) {
    await page.keyboard.press('Tab');
    await expect(press(page, name)).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(press(page, 'Replay')).toBeFocused();
  expect((await paidBy(page)).You).toBe('You win as South: Share: 2,000: +8,000 +600 for counters');
});

test('who pays what: the points and the counters travel to the winner, unless motion is reduced', async ({ page }) => {
  const travelling = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .map(({ effect }) => effect as KeyframeEffect)
        .filter(({ pseudoElement, target }) => pseudoElement === '::after' && target!.matches('.fu-pay [data-pays]'))
        .map(({ target }) => target!.getAttribute('data-pays')),
    );
  await page.goto('/riichi/game');
  await press(page, 'Next').click();
  expect(await travelling()).toEqual([]);
  expect(await paidBy(page)).toEqual(PAID_EXAMPLE);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await press(page, 'Replay').click();
  await press(page, 'Next').click();
  expect((await travelling()).sort()).toEqual(['1,000', '1,000', '2,000', '200', '200', '200']);
});

test('by keyboard and touch from Riichi yaku to a whole game and on to play', async ({ page }) => {
  await page.goto('/riichi/yaku');
  await button(page, 'Next A whole game').press('Enter');
  await expect(page.getByRole('heading', { name: 'A whole game', level: 1 })).toBeFocused();
  // A link and the payments come first: three numbers, two pairs of buttons and the one that pays.
  for (let stop = 0; stop < 10; stop++) await page.keyboard.press('Tab');
  await expect(button(page, 'Next Hand builder: Riichi')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: 'Your hand' })).toBeVisible();
});

for (const [from, link, to, title] of [
  ['/riichi/game', 'Hand scoring', '/scoring', 'Scoring a hand'],
  ['/riichi/yaku', 'Counting fu', '/fu', 'Counting fu'],
] as const) {
  test(`the link from ${from} opens ${to} without a reload, and Back returns`, async ({ page }) => {
    await page.goto(from);
    await page.evaluate(() => (document.body.dataset.kept = 'yes'));
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(to);
    await page.goBack();
    await expect(page.getByRole('link', { name: link, exact: true })).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-kept', 'yes');
    // The arrow still leads to the road.
    await page.getByRole('link', { name: link, exact: true }).click();
    await button(page, 'Levels').click();
    await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
  });
}
