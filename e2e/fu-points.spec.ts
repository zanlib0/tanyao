import { expect, test, type Page } from '@playwright/test';
import { chartPlace, createRandom, dealFuPoints, explainPayment, paidFor, scoreOfPoints, type FuPoints, type Wind } from '../src/rules';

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

async function openPoints(page: Page) {
  await page.goto('./');
  await button(page, 'Fu').click();
  await button(page, 'Points').click();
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

test('the guide teaches the chart and every rule', async ({ page }) => {
  await openPoints(page);
  await expect(button(page, 'Points')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    '1. Memorise the top row',
    '2. Halving the fu costs one han',
    '3. From 5 han, ignore the fu',
    '4. A self-draw splits it',
    '5. As East, you are paid more',
  ]);
  for (const text of [
    'Each han roughly doubles it, up to 8000.',
    '20 fu with 3 han pays like 40 with 2.',
    '25 fu with 3 han pays like 50 with 2.',
    'East pays half, the others a quarter each, rounded up to the next 100.',
    '30 fu with 3 han is 3900: East pays 2000, the others 1000 each.',
    'A Ron pays about 1.5 times as much, with a chart of its own.',
    'On a self-draw everyone pays the East half, from the charts for not East.',
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  const charts = await page
    .getByRole('table')
    .evaluateAll((tables) =>
      tables.map((table) => [...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent).join(' '))),
    );
  expect(charts).toEqual([
    ['1 han 1000 1300 1600', '2 han 2000 2600 3200', '3 han 3900 5200 6400', '4 han 7700 8000 8000'],
    ['5 han 8000', '6–7 han 12000', '8–10 han 16000', '11–12 han 24000', '13+ han 32000'],
    ['1 han 1500 2000 2400', '2 han 2900 3900 4800', '3 han 5800 7700 9600', '4 han 11600 12000 12000'],
    ['5 han 12000', '6–7 han 18000', '8–10 han 24000', '11–12 han 36000', '13+ han 48000'],
  ]);
  // The formula is for after a miss.
  await expect(page.getByRole('main')).not.toContainText('doubled');
});

test('every missed question shows its place in the chart and the calculation, and comes back', async ({ page }) => {
  await openPoints(page);
  await button(page, 'Start').click();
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
      right.length === 1 ? `${right[0]}, not 99` : `East ${right[0]}, not 99Others ${right[1]}, not 99`,
    );
    const place = chartPlace(hand);
    const chart = page.getByRole('table', { name: place.east ? 'Ron, as East' : 'Ron, not East' });
    await expect(chart.locator('[aria-current]')).toHaveCount(1);
    const [row, column] = await chart.locator('[aria-current]').evaluate((cell) => {
      const { parentElement, cellIndex } = cell as HTMLTableCellElement;
      return [
        parentElement!.querySelector('th')!.textContent,
        cell.closest('table')!.querySelector('thead')?.rows[0]!.cells[cellIndex]!.textContent ?? null,
      ];
    });
    expect(parseInt(row!)).toBe(place.han);
    expect(column).toBe(place.fu === null ? null : `${place.fu} fu`);
    await expect(page.locator('.points-working li')).toHaveText([
      ...place.steps,
      ...explainPayment(scoreOfPoints(hand), hand.seat),
    ]);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'All counted' })).toBeFocused();
  await expect(button(page, 'Points')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Again').click();
  await expect(left(page)).toHaveText('10 left');
  // One step back is the guide and the next is the picker, past the finished round.
  await page.goBack();
  await expect(button(page, 'Start')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Levels' })).toBeVisible();
});

test('only the amount that was wrong is corrected', async ({ page }) => {
  await openPoints(page);
  await button(page, 'Start').click();
  const [east, others] = amounts(await until(page, split));
  await type(page, [east!, 99]);
  await expect(page.locator('.typed__correct p')).toHaveText([`East ${east}`, `Others ${others}, not 99`]);
});

test('two amounts by keyboard: moving between them, and correcting one', async ({ page }) => {
  await openPoints(page);
  await button(page, 'Start').click();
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
  await button(page, 'Start').click();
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
  await button(page, 'Start').click();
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
  await button(page, 'Start').click();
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
    for (const points of right) expect(words).not.toContain(String(points));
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
  // A round with East's own chart, whose amounts are the longest, and 10 han or more.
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
    await button(page, 'Start').click();
    const row = (await entries(page).first().boundingBox())!.y;
    const keys = await button(page, 'OK').boundingBox();
    const missed = new Set<string>();
    const check = async () => {
      const at = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
        const range = document.createRange();
        const texts = [...document.querySelectorAll('.typed__say, .points-asked p, .typed__why :is(th, td, li, caption)')];
        return {
          head: rect('.topbar')!.bottom,
          asked: rect('.points-asked')!,
          worth: rect('.points-asked__worth')!.height,
          question: rect('.typed__question')!,
          say: rect('.typed__say')!,
          other: (rect('.typed__why') ?? rect('.typed__keys'))!,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          // Words wider than the box they are in, or a chart wider than its column.
          spilt: texts.filter((element) => {
            if (!element.textContent) return false;
            range.selectNodeContents(element);
            const [box, words] = [element.getBoundingClientRect(), range.getBoundingClientRect()];
            return words.left < box.left - 1 || words.right > box.right + 1;
          }).map((element) => element.textContent),
          chart: rect('.pay-chart')?.right ?? 0,
        };
      });
      expect(at.overflow, size).toBe(0);
      expect(at.spilt, size).toEqual([]);
      expect(at.asked.top, size).toBeGreaterThanOrEqual(at.head);
      expect(at.worth, size).toBeLessThan(70);
      expect(at.say.top, size).toBeGreaterThanOrEqual(at.asked.bottom);
      expect(at.say.bottom, size).toBeLessThanOrEqual(height);
      expect(at.chart, size).toBeLessThanOrEqual(at.other.right + 0.5);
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
    await button(page, 'Points').click();
  }
});
