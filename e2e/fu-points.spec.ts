import { expect, test, type Page } from '@playwright/test';
import { createRandom, dealFuPoints, paidFor, shareMethod, type FuPoints, type Wind } from '../src/rules';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const left = (page: Page) => page.getByRole('status');
const entries = (page: Page) => page.getByRole('textbox');
const entry = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const asked = (page: Page) => page.getByRole('group', { name: 'Hand', exact: true });
const continueButton = (page: Page) => button(page, 'Continue');

/** The question on the screen. */
async function read(page: Page): Promise<FuPoints> {
  const said = (await asked(page).innerText()).replace(/\s+/g, ' ');
  const [, fu, han, seat, won] = /^(\d+) fu, (\d+) han (\w+), (Ron|self-draw)$/.exec(said)!;
  return {
    fu: Number(fu),
    han: Number(han),
    seat: seat!.toLowerCase() as Wind,
    won: won === 'Ron' ? 'ron' : 'self-draw',
  };
}

const amounts = (hand: FuPoints) => paidFor(hand).map(({ points }) => points);
const comma = (points: number) => points.toLocaleString('en');
/** The text of each step, its lines run together as the page has them. */
const steps = (hand: FuPoints) =>
  shareMethod(hand).map(({ name, lines }) => (lines.length === 1 ? `${name}: ${lines[0]}` : `${name}:${lines.join('')}`));

async function openPoints(page: Page) {
  await page.goto('./');
  await button(page, 'Points drill').click();
}

async function type(page: Page, points: readonly number[]) {
  for (const amount of points) {
    await page.keyboard.type(String(amount));
    await page.keyboard.press('Enter');
  }
}

/** Answers until a question of the sort wanted is asked, and gives that one. */
async function until(page: Page, wanted: (hand: FuPoints) => boolean): Promise<FuPoints> {
  for (;;) {
    const hand = await read(page);
    if (wanted(hand)) return hand;
    const count = parseInt(await left(page).innerText());
    await type(page, amounts(hand));
    await expect(left(page)).toHaveText(`${count - 1} left`);
  }
}

const split = (hand: FuPoints) => paidFor(hand).length === 2;

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the guide gives the method, worked examples, stepper, tips and limits, with no chart of fu and han', async ({
  page,
}) => {
  await page.goto('./');
  await button(page, 'From fu to points').click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'The method',
    'Worked examples',
    'Step through a hand',
    'Mental-math tips',
  ]);
  await expect(page.locator('.fu-points__algorithm li')).toHaveText([
    'Start with the fu.',
    'Double it twice for free.',
    'Double it once per han. This is one share.',
  ]);
  await expect(page.locator('.fu-points__shares li')).toHaveText([
    'East tsumo: each opponent pays 2 shares.',
    'Non-East tsumo: East pays 2 shares, the others 1 share each.',
    'East ron: discarder pays 6 shares.',
    'Non-East ron: discarder pays 4 shares.',
  ]);
  const main = page.getByRole('main');
  for (const text of [
    'East pays and is paid double.',
    'Round each payment up to the next 100, never the share.',
    'If a share reaches 2,000, it is capped at 2,000: a mangan, meaning "full score."',
    '30 fu, 4 han, non-East ron',
    '1,920 is under 2,000, so it is not mangan.',
    '40 fu, 4 han, non-East ron',
    '2,560 reaches 2,000, so the share stops at 2,000 (mangan)',
    '2 shares is one extra doubling, 4 shares is two.',
    'Doubling fu equals adding 1 han.',
    '60 fu, 2 han pays the same as 30 fu, 3 han',
  ]) {
    await expect(main).toContainText(text);
  }
  await expect(main).not.toContainText(/dealer|exceeds 2,000/i);
  // The only table is that of the limits, the same as in Counting han.
  await expect(page.getByRole('table')).toHaveCount(1);
  const limits = page.getByRole('table', { name: 'Limits' });
  const shown = await limits.innerHTML();
  await expect(limits.getByRole('row')).toHaveCount(6);
  await page.goto('./scoring/han');
  expect(await limits.innerHTML()).toBe(shown);
});

const stepper = (page: Page) => page.locator('.doubling');
const pickNumber = (page: Page, name: string) => stepper(page).getByRole('combobox', { name, exact: true });
const stepButton = (page: Page, name: string) => stepper(page).getByRole('button', { name, exact: true });
const visibleSteps = (page: Page) =>
  stepper(page)
    .locator('.doubling__steps li')
    .evaluateAll((all) =>
      all.map((item) =>
        [...item.children]
          .map((child) => child.textContent.trim())
          .join(' | '),
      ),
    );

test('the doubling stepper opens at step 1 with nothing worked out, steps through, replays, and resets on input change', async ({
  page,
}) => {
  await page.goto('./fu/points');
  await stepButton(page, 'Next').scrollIntoViewIfNeeded();
  const controlsY = (await stepButton(page, 'Next').boundingBox())!.y;

  await expect(pickNumber(page, 'Fu')).toHaveValue('30');
  await expect(pickNumber(page, 'Han')).toHaveValue('3');
  await expect(stepper(page).locator('[aria-pressed="true"]')).toHaveText(['Tsumo', 'South']);
  await expect(stepButton(page, 'Back')).toHaveAttribute('aria-disabled', 'true');
  await expect(stepButton(page, 'Next')).toBeVisible();
  await expect(stepButton(page, 'Replay')).toHaveCount(0);
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 5');
  expect(await visibleSteps(page)).toEqual(['1. Start with the fu | 30']);
  // Nothing from later steps is worked out or present yet.
  await expect(stepper(page)).not.toContainText('960');
  await expect(stepper(page)).not.toContainText('2,000');

  const expected = [
    '1. Start with the fu | 30',
    '2. Double twice for free | 60, 120',
    '3. Double once per han | 240, 480, 960. This is one share',
    '4. Collect the shares | East pays 2 shares: 1,920 | Others pay 1 share each: 960',
    '5. Round up to the next 100 | East pays 2,000 | Others pay 1,000 each',
  ];

  for (let at = 2; at <= 5; at++) {
    await stepButton(page, 'Next').click();
    await expect(stepper(page).locator('.doubling__progress')).toHaveText(`Step ${at} of 5`);
    expect(await visibleSteps(page)).toEqual(expected.slice(0, at));
    await expect(stepper(page).locator('.doubling__steps li[aria-current="step"]')).toContainText(
      expected[at - 1]!.split(' | ')[0]!,
    );
    // The controls stay put while steps appear below them.
    const nextOrReplay = at < 5 ? stepButton(page, 'Next') : stepButton(page, 'Replay');
    expect((await nextOrReplay.boundingBox())!.y).toBeCloseTo(controlsY, 0);
  }

  await expect(stepButton(page, 'Replay')).toBeVisible();
  await expect(stepButton(page, 'Next')).toHaveCount(0);

  // Back works by keyboard and keeps focus even at step 1.
  await stepButton(page, 'Back').focus();
  await page.keyboard.press('Enter');
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 4 of 5');
  await expect(stepButton(page, 'Next')).toBeVisible();

  // Advance to the end, then Replay resets to step 1.
  await stepButton(page, 'Next').press('Enter');
  await stepButton(page, 'Replay').press('Enter');
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 5');
  expect(await visibleSteps(page)).toEqual(expected.slice(0, 1));

  // Changing any input resets to step 1.
  await stepButton(page, 'Next').click();
  await stepButton(page, 'Next').click();
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 3 of 5');
  await stepButton(page, 'East').click();
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 5');
  await stepButton(page, 'Next').click();
  await stepButton(page, 'Ron').click();
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 5');
  await stepButton(page, 'Next').click();
  await pickNumber(page, 'Fu').selectOption('40');
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 5');
  await stepButton(page, 'Next').click();
  await pickNumber(page, 'Han').selectOption('4');
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 4');
});

test('the doubling stepper enforces valid fu/han combinations and disables fu at 5+ han', async ({ page }) => {
  await page.goto('./fu/points');
  const offered = (name: string) => pickNumber(page, name).locator('option').allInnerTexts();

  expect(await offered('Fu')).toEqual(['20', '25', '30', '40', '50', '60', '70']);
  await pickNumber(page, 'Fu').selectOption('20');
  expect(await offered('Han')).toEqual(['2', '3', '4', '5', '6-7', '8-10', '11-12', '13+']);

  // Switching to Ron makes 20 fu impossible, so fu adjusts to 30.
  await stepButton(page, 'Ron').click();
  await expect(pickNumber(page, 'Fu')).toHaveValue('30');
  expect(await offered('Fu')).toEqual(['25', '30', '40', '50', '60', '70']);

  // Picking 5+ han disables fu as "Any" and steps straight from the limit share to payouts.
  await pickNumber(page, 'Han').selectOption({ label: '6-7' });
  await expect(pickNumber(page, 'Fu')).toBeDisabled();
  expect(await offered('Fu')).toEqual(['Any']);
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 1 of 2');
  expect(await visibleSteps(page)).toEqual(['1. From 5 han, fu do not count | Haneman, 6 han: a share of 3,000']);

  await stepButton(page, 'Next').click();
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 2 of 2');
  expect(await visibleSteps(page)).toEqual([
    '1. From 5 han, fu do not count | Haneman, 6 han: a share of 3,000',
    '2. Collect the shares | East owes 2 shares, the others 1 each | Discarder pays all 4: 12,000',
  ]);
  await expect(stepButton(page, 'Replay')).toBeVisible();
});

test('the doubling stepper works with touch and with motion enabled across phone and desktop sizes', async ({
  browser,
}) => {
  const context = await browser.newContext({ hasTouch: true });
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./fu/points');

  for (const [width, height] of [
    [360, 740],
    [640, 360],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${width}x${height}`).toBe(0);
  }

  await page.setViewportSize({ width: 360, height: 740 });
  await stepButton(page, 'Ron').tap();
  await stepButton(page, 'Next').tap();
  await expect(stepper(page).locator('.doubling__progress')).toHaveText('Step 2 of 5');
  await context.close();
});

test('every missed question shows the payment and its steps, without a chart, and comes back', async ({ page }) => {
  await openPoints(page);
  const missed = new Set<string>();
  for (let remaining = 10; remaining > 0; ) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const said = await asked(page).innerText();
    const hand = await read(page);
    const right = amounts(hand);
    if (missed.has(said)) {
      await type(page, right);
      remaining--;
      continue;
    }
    missed.add(said);
    await type(page, right.map(() => 99));
    await expect(page.locator('.typed__correct')).toHaveText(
      right.length === 1 ? `${comma(right[0]!)}, not 99` : `East ${comma(right[0]!)}, not 99Others ${comma(right[1]!)}, not 99`,
    );
    await expect(page.locator('.points-working li')).toHaveText(steps(hand));
    await expect(page.getByRole('table')).toHaveCount(0);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
  await button(page, 'Again').click();
  await expect(left(page)).toHaveText('10 left');
  // Neither round is a step back: the road is.
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('only the amount that was wrong is corrected', async ({ page }) => {
  await openPoints(page);
  const [east, others] = amounts(await until(page, split));
  await type(page, [east!, 99]);
  await expect(page.locator('.typed__correct p')).toHaveText([`East ${comma(east!)}`, `Others ${comma(others!)}, not 99`]);
});

test('two amounts by keyboard: moving between them, and correcting one', async ({ page }) => {
  await openPoints(page);
  // Every round has these. From 5 han, an amount can fill the field and leave no room for one digit more.
  const right = amounts(await until(page, (hand) => split(hand) && hand.han < 5));
  const [east, others] = [entry(page, 'East pays'), entry(page, 'Others each')];
  const before = await left(page).innerText();
  await expect(east).toBeFocused();
  // Nothing typed is no answer.
  await page.keyboard.press('Enter');
  await expect(east).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(others).toBeFocused();
  await page.keyboard.type(`x${right[1]}`);
  // Enter goes to what is still missing.
  await page.keyboard.press('Enter');
  await expect(east).toBeFocused();
  await page.keyboard.type('123456789');
  await expect(east).toHaveValue('12345');
  for (let digit = 0; digit < 5; digit++) await page.keyboard.press('Backspace');
  await page.keyboard.type(String(right[0]));
  // Typed from elsewhere, digits go where they last went.
  await east.evaluate((element) => element.blur());
  await page.keyboard.type('7');
  await expect(east).toHaveValue(`${right[0]}7`);
  await page.keyboard.press('Backspace');
  await expect(others).toHaveValue(String(right[1]));
  await page.keyboard.press('Enter');
  await expect(left(page)).not.toHaveText(before);
  await expect(continueButton(page)).toHaveCount(0);
  await expect(entries(page).first()).toBeFocused();
  await expect(entries(page).first()).toHaveValue('');
});

test('two amounts with the keys on the screen', async ({ page }) => {
  await openPoints(page);
  await until(page, split);
  const [east, others] = [entry(page, 'East pays'), entry(page, 'Others each')];
  await button(page, '4').click();
  await button(page, '5').click();
  // The second half of a double press is not a second OK.
  await button(page, 'OK').dblclick();
  await expect(others).toBeFocused();
  await button(page, '6').click();
  await east.click();
  await button(page, 'Delete').click();
  await expect(east).toHaveValue('4');
  await expect(others).toHaveValue('6');
  await button(page, 'OK').dblclick();
  await expect(continueButton(page)).toBeFocused();
  await expect(page.locator('.typed__correct')).toHaveText(/not 4.*not 6$/);
});

test('a held Enter does not pass over the second amount or the correction', async ({ page }) => {
  await openPoints(page);
  await until(page, split);
  await page.keyboard.type('4');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await expect(entry(page, 'Others each')).toBeFocused();
  await page.keyboard.up('Enter');
  await page.keyboard.type('6');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await expect(continueButton(page)).toBeFocused();
  await page.keyboard.up('Enter');
});

test('nothing gives the answer away while a question is open', async ({ page }) => {
  await openPoints(page);
  for (let remaining = 10; remaining > 0; remaining--) {
    await expect(left(page)).toHaveText(`${remaining} left`);
    const right = amounts(await read(page));
    await expect(page.getByRole('table')).toHaveCount(0);
    const words = await page.getByRole('main').evaluate((main) =>
      [
        main.textContent,
        ...[...main.querySelectorAll('*')].flatMap((element) => [...element.attributes].map(({ value }) => value)),
      ].join(' '),
    );
    for (const points of right) {
      expect(words).not.toContain(String(points));
      expect(words).not.toContain(comma(points));
    }
    expect(words).not.toMatch(/half|quarter|mangan|haneman|baiman|yakuman|double/i);
    await type(page, right);
  }
});

const SIZES = [
  [360, 640],
  [360, 740],
  [640, 360],
  [740, 360],
  [1280, 720],
  // On its side, with the browser's bars showing.
  [560, 280],
  [560, 320],
  [667, 280],
  [930, 400],
] as const;

test('everything fits, nothing overlaps, and the controls stay put', async ({ page }) => {
  test.slow();
  // A round with East's Ron of 4 han, whose amounts are long, and 10 han or more.
  const wanted = (hands: readonly FuPoints[]) =>
    hands.some(({ han, seat, won }) => han === 4 && seat === 'east' && won === 'ron') &&
    hands.some((hand) => hand.han >= 10 && split(hand));
  let seed = 1;
  while (!wanted(dealFuPoints(createRandom(seed)))) seed++;
  await page.addInitScript((random) => {
    Math.random = () => random;
  }, (seed + 0.5) / 1_000_000);
  await openPoints(page);
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), size).toBeLessThanOrEqual(width);
    const row = (await entries(page).first().boundingBox())!.y;
    const keys = await button(page, 'OK').boundingBox();
    const missed = new Set<string>();
    const check = async () => {
      const at = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
        const range = document.createRange();
        const texts = [...document.querySelectorAll('.typed__say, .points-asked p, .typed__why li')];
        return {
          head: rect('.topbar')!.bottom,
          asked: rect('.points-asked')!,
          worth: rect('.points-asked__worth')!.height,
          question: rect('.typed__question')!,
          say: rect('.typed__say')!,
          other: (rect('.typed__why') ?? rect('.typed__keys'))!,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          // Words wider than the box they are in, or steps wider than their column.
          spilt: texts.filter((element) => {
            if (!element.textContent) return false;
            range.selectNodeContents(element);
            const [box, words] = [element.getBoundingClientRect(), range.getBoundingClientRect()];
            return words.left < box.left - 1 || words.right > box.right + 1;
          }).map((element) => element.textContent),
          steps: rect('.points-working')?.right ?? 0,
        };
      });
      expect(at.overflow, size).toBe(0);
      expect(at.spilt, size).toEqual([]);
      expect(at.asked.top, size).toBeGreaterThanOrEqual(at.head);
      expect(at.worth, size).toBeLessThan(70);
      expect(at.say.top, size).toBeGreaterThanOrEqual(at.asked.bottom);
      expect(at.say.bottom, size).toBeLessThanOrEqual(height);
      expect(at.steps, size).toBeLessThanOrEqual(at.other.right + 0.5);
      if (at.other.left < at.question.right) expect(at.other.top, size).toBeGreaterThanOrEqual(at.say.bottom);
    };
    for (let remaining = 10; remaining > 0; ) {
      await expect(left(page)).toHaveText(`${remaining} left`);
      // The same with one field and with two.
      expect((await entries(page).first().boundingBox())!.y, size).toBe(row);
      expect(await button(page, 'OK').boundingBox(), size).toEqual(keys);
      await expect(button(page, 'OK')).toBeInViewport({ ratio: 1 });
      await check();
      const said = await asked(page).innerText();
      const right = amounts(await read(page));
      if (missed.has(said)) {
        await type(page, right);
        remaining--;
        continue;
      }
      missed.add(said);
      await type(page, right.map(() => 99999));
      await expect(continueButton(page)).toBeFocused();
      await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
      await check();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(page.locator('.points-working li').last()).toBeInViewport({ ratio: 1 });
      if (width > height && height < 540) {
        await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
        await check();
      }
      await continueButton(page).click();
    }
    await expect(page.getByRole('heading', { name: 'All counted' })).toBeVisible();
    await page.reload();
  }
});

test('the title of the points guide is not cut from the bar of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./fu/points');
  await expect(page.getByRole('heading', { level: 1 }).getByText('Fu to points')).toBeInViewport({ ratio: 1 });
});
