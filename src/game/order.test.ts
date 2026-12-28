import { expect, test } from 'vitest';
import { isOrderOf, moveTo, reconcile, stepTarget } from './order';

// The hand as dealt, and the same tiles as the round sorts them.
const DEALT = [30, 10, 40, 20];
const SORTED = [10, 20, 30, 40];

test('the dealt order stands, with the drawn tile apart', () => {
  expect(reconcile(DEALT, SORTED, 25)).toEqual(DEALT);
});

test('discarding from the hand closes the gap, and the drawn tile joins at the right', () => {
  // 25 was drawn and never placed; 40 is discarded and 50 drawn.
  expect(reconcile(DEALT, [10, 20, 25, 30], 50)).toEqual([30, 10, 20, 25]);
});

test('discarding the drawn tile moves nothing', () => {
  expect(reconcile(DEALT, SORTED, 50)).toEqual(DEALT);
});

test('a placed drawn tile stays where it was put', () => {
  const placed = moveTo(DEALT, 25, 1);
  expect(placed).toEqual([30, 25, 10, 40, 20]);
  expect(reconcile(placed, SORTED, 25)).toEqual(placed);
  // Kept through the next discard.
  expect(reconcile(placed, [10, 20, 25, 30], 50)).toEqual([30, 25, 10, 20]);
});

test('discarding a placed drawn tile leaves the rest as they were', () => {
  expect(reconcile(moveTo(DEALT, 25, 2), SORTED, 50)).toEqual(DEALT);
});

test('a placed drawn tile that was discarded is gone even with no next draw', () => {
  expect(reconcile(moveTo(DEALT, 25, 0), SORTED, null)).toEqual(DEALT);
});

test('a Kan takes its four tiles; an unplaced drawn tile joins at the right', () => {
  const dealt = [5, 1, 9, 2, 3];
  // 1, 2, 3 and drawn 4 make the Kan.
  expect(reconcile(dealt, [5, 9], 60)).toEqual([5, 9]);
  // Another four make it, and drawn 25 is kept.
  expect(reconcile([5, 1, 9, 2, 3, 4], [9, 25], 60)).toEqual([9, 25]);
});

test('a tile moves to the position asked for, within the ends', () => {
  expect(moveTo(DEALT, 30, 2)).toEqual([10, 40, 30, 20]);
  expect(moveTo(DEALT, 20, 0)).toEqual([20, 30, 10, 40]);
  expect(moveTo(DEALT, 20, -1)).toEqual([20, 30, 10, 40]);
  expect(moveTo(DEALT, 30, 9)).toEqual([10, 40, 20, 30]);
});

test('steps stop at the ends of the hand', () => {
  expect(stepTarget(DEALT, 30, -1)).toBeNull();
  expect(stepTarget(DEALT, 30, 1)).toBe(1);
  expect(stepTarget(DEALT, 20, 1)).toBeNull();
  expect(stepTarget(DEALT, 20, -1)).toBe(2);
});

test('the drawn tile apart steps left to the end of the hand, and not right', () => {
  expect(stepTarget(DEALT, 25, -1)).toBe(4);
  expect(stepTarget(DEALT, 25, 1)).toBeNull();
});

test('a remembered order is used only if it is of the tiles held', () => {
  expect(isOrderOf([30, 10, 40, 20], SORTED, 25)).toBe(true);
  expect(isOrderOf([30, 25, 10, 40, 20], SORTED, 25)).toBe(true);
  for (const wrong of [
    [30, 10, 40],
    [30, 10, 40, 40],
    [30, 10, 40, 20, 50],
    [30, 10, 40, 25],
    [30, 10, 40, 20, 20],
    '30,10,40,20',
    undefined,
  ]) {
    expect(isOrderOf(wrong, SORTED, 25)).toBe(false);
  }
});
