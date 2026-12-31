/**
 * Touch input and phone-viewport checks, run in the `phone` project (360x740, hasTouch: true).
 * Specs that already call `test.use({ hasTouch: true })` stay in `chromium`.
 */
import { expect, test, type Page } from '@playwright/test';
import type { FixedDeal } from '../src/rules';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const road = (page: Page) => page.getByRole('list', { name: 'Levels' });
const stop = (page: Page, name: string) => road(page).getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => road(page).getByRole('checkbox', { name: `Done: ${name}`, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const hand = (page: Page) => page.getByRole('group', { name: 'Your hand', exact: true });
const left = (page: Page) => page.getByRole('status');

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('road checkboxes, stops, guides, Start here and Credits work by touch', async ({ page }) => {
  await page.goto('./');
  await box(page, 'Tiles: dragons').tap();
  await expect(box(page, 'Tiles: dragons')).toBeChecked();
  await box(page, 'Tiles: dragons').tap();
  await expect(box(page, 'Tiles: dragons')).not.toBeChecked();

  await page.getByText('Start here', { exact: true }).tap();
  await expect(heading(page, 'Welcome')).toBeVisible();
  await button(page, 'Next Basics').tap();
  await expect(heading(page, 'Basics')).toBeVisible();
  await button(page, 'Levels').tap();

  await stop(page, 'Tiles: dragons').tap();
  await button(page, 'Next Memory drill: dragons').tap();
  await expect(page.getByRole('heading', { name: 'Which tile is this?' })).toBeVisible();
  await button(page, 'Levels').tap();

  await stop(page, 'Playing Junior').tap();
  await expect(heading(page, 'Playing Junior')).toBeVisible();
  await button(page, 'Levels').tap();
  await stop(page, 'Junior yaku').tap();
  await button(page, 'Next Hand builder: Junior').tap();
  await expect(hand(page).getByRole('button')).toHaveCount(14);
  await button(page, 'Levels').tap();
  await expect(stop(page, 'Hand builder: Junior')).toBeFocused();

  await page.getByRole('link', { name: 'Credits', exact: true }).tap();
  await expect(heading(page, 'Credits')).toBeVisible();
});

test('guide stops and drills open and return by touch', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Tile efficiency').tap();
  await button(page, 'Next Hand builder: Baby').tap();
  await expect(hand(page)).toBeVisible();
  await button(page, 'Levels').tap();

  await button(page, 'Family yaku').tap();
  await button(page, 'Next Hand builder: Family').tap();
  await expect(hand(page)).toBeVisible();
  await button(page, 'Levels').tap();

  await button(page, 'Playing Riichi').tap();
  await button(page, 'Next Kan').tap();
  await expect(heading(page, 'Kan')).toBeVisible();
  await button(page, 'Levels').tap();
  await button(page, 'Kan').tap();
  await button(page, 'Next Riichi yaku').tap();
  await expect(heading(page, 'Riichi yaku')).toBeVisible();
  await button(page, 'Levels').tap();

  await button(page, 'Strategy: optional').tap();
  await expect(heading(page, 'Strategy')).toBeVisible();
  await button(page, 'Levels').tap();

  await button(page, 'Fu drill: pieces').tap();
  await expect(left(page)).toHaveText('20 left');
  await button(page, 'Levels').tap();
  await expect(road(page)).toBeVisible();
});

test('Baby table row and diagram choices respond to touch', async ({ page }) => {
  await page.goto('/baby');
  const diagram = page.locator('.pay-diagram');
  const share = diagram.getByRole('cell', { name: '500' });
  await share.scrollIntoViewIfNeeded();
  const area = (await share.boundingBox())!;
  await page.touchscreen.tap(area.x + area.width - 4, area.y + area.height / 2);
  await expect(diagram.getByRole('button', { name: '2', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await diagram.getByRole('button', { name: 'Ron', exact: true }).tap();
  await expect(diagram.getByRole('button', { name: 'Ron', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await diagram.getByRole('button', { name: 'Next', exact: true }).tap();
  await expect(diagram.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
});

test('Junior, Family and Riichi diagrams respond to touch', async ({ page }) => {
  const section = (name: string) =>
    page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });

  await page.goto('/junior');
  const calls = page.locator('.call-diagram');
  await calls.getByRole('button', { name: 'Pon', exact: true }).tap();
  await calls.getByRole('button', { name: 'Across', exact: true }).tap();
  await expect(calls.getByRole('button', { name: 'Across', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/dora');
  const reading = section('Reading the indicator');
  await reading.getByRole('button', { name: 'Dragons', exact: true }).tap();
  await expect(reading.getByRole('button', { name: 'Dragons', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/family');
  const furiten = page.locator('.call-diagram');
  await furiten.getByRole('button', { name: 'Next', exact: true }).tap();
  await expect(furiten.getByRole('listitem').filter({ visible: true })).toHaveCount(2);

  await page.goto('/riichi');
  const wall = page.locator('.wall-diagram');
  await wall.getByRole('button', { name: 'Next', exact: true }).tap();
  await expect(wall.locator('.wall-map__ring--side')).toHaveCount(1);

  await page.goto('/riichi/kan');
  const kan = page.locator('.call-diagram');
  await kan.getByRole('button', { name: 'Open', exact: true }).tap();
  await kan.getByRole('button', { name: 'Left', exact: true }).tap();
  await expect(kan.getByRole('button', { name: 'Left', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/riichi/game');
  const payments = page.locator('.fu-pay');
  await payments.getByRole('button', { name: 'Ron', exact: true }).tap();
  await expect(payments.getByRole('button', { name: 'Ron', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

const RON: FixedDeal = {
  hand: '234m567m23p678s55s',
  draws: '9m',
  opponents: '1p',
};

test('Ron: drawing and winning work by touch', async ({ page }) => {
  await page.addInitScript((hook) => (window.tanyaoTest = hook), { deals: [RON] });
  await page.goto('./?level=family&seed=1');
  await hand(page).getByRole('button', { name: /just drawn$/ }).tap();
  await button(page, 'Win').tap();
  await expect(page.locator('.result__title')).toHaveText('Ron from the left');
});
