import { expect, test } from 'vitest';
import { getLevel } from './levels';
import { createRandom } from './random';
import { BREAK_EXAMPLE_DICE, SEATS, SIDE_STACKS, sideOfRoll, type WallStack } from './tablePlay';
import { dealTakes, rollDice, totalOf, WALL_STEPS, wallAt } from './wallSteps';

const ROLLS = Array.from({ length: 11 }, (_, at) => at + 2);
const id = ({ side, fromRight }: WallStack) => `${side}${fromRight}`;
const initials = (roll: number, tiles?: string) =>
  dealTakes(roll)
    .filter((take) => !tiles || take.tiles === tiles)
    .map(({ seat }) => seat[0]!.toUpperCase())
    .join('');

test('two dice reach every total from 2 to 12, and no other', () => {
  const random = createRandom(1);
  const rolls = Array.from({ length: 1000 }, () => rollDice(random));
  expect([...new Set(rolls.map(totalOf))].sort((a, b) => a - b)).toEqual(ROLLS);
  expect(new Set(rolls.flat())).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  expect(totalOf(BREAK_EXAMPLE_DICE)).toBe(10);
});

test('East takes first: fours three times round, then singles, top before under, then one more', () => {
  expect(initials(10)).toBe('ESWNESWNESWN' + 'ESWN' + 'E');
  expect(initials(10, 'top')).toBe('EWE');
  expect(initials(10, 'under')).toBe('SN');
  const [first] = dealTakes(10);
  expect(first!.stacks.map(id)).toEqual(['south11', 'south12']);
  // The fourth take goes round the corner, on to East's side.
  expect(dealTakes(10)[3]!.stacks.map(id)).toEqual(['south17', 'east1']);
  expect(dealTakes(10).slice(12).map(({ stacks }) => stacks.map(id))).toEqual([
    ['north1'],
    ['north1'],
    ['north2'],
    ['north2'],
    ['north3'],
  ]);
});

test.each(ROLLS)('a roll of %i: the wall runs on unbroken from the dead wall to the deal', (roll) => {
  const { side, breakAfter, dead, indicator, takes, held } = wallAt(roll, 'extra');
  expect(side).toBe(sideOfRoll(roll));
  expect(breakAfter).toEqual({ side, fromRight: roll });
  // Clockwise, which is each side from its owner's right, then the side to that owner's left.
  const clockwise = ['east', 'north', 'west', 'south'].flatMap((each) =>
    Array.from({ length: SIDE_STACKS }, (_, at) => `${each}${at + 1}`),
  );
  const start = clockwise.indexOf(id(breakAfter!));
  const around = (steps: number) => clockwise[(start + steps + clockwise.length) % clockwise.length];
  expect(dead.map(id)).toEqual([0, 1, 2, 3, 4, 5, 6].map((at) => around(-at)));
  expect(id(indicator!.stack)).toBe(around(-2));
  const taken = [...new Set(takes.flatMap(({ stacks }) => stacks.map(id)))];
  expect(taken).toEqual(Array.from({ length: 27 }, (_, at) => around(at + 1)));
  const { handSize } = getLevel('riichi');
  expect(held).toEqual({ east: handSize + 1, south: handSize, west: handSize, north: handSize });
});

test('each step adds its own part and keeps the ones before', () => {
  const views = WALL_STEPS.map((step) => wallAt(10, step));
  expect(views.map(({ side }) => side !== undefined)).toEqual([false, true, true, true, true, true, true]);
  expect(views.map(({ breakAfter }) => breakAfter !== undefined)).toEqual([false, false, true, true, true, true, true]);
  expect(views.map(({ dead }) => dead.length)).toEqual([0, 0, 0, 7, 7, 7, 7]);
  expect(views.map(({ indicator }) => indicator !== undefined)).toEqual([false, false, false, true, true, true, true]);
  // The indicator is turned up only once East has the last tile of the deal.
  expect(views.map(({ indicator }) => indicator?.faceUp)).toEqual([undefined, undefined, undefined, false, false, false, true]);
  expect(views.map(({ held }) => SEATS.map((seat) => held[seat]).join())).toEqual([
    '0,0,0,0',
    '0,0,0,0',
    '0,0,0,0',
    '0,0,0,0',
    '12,12,12,12',
    '13,13,13,13',
    '14,13,13,13',
  ]);
  expect(views[0]!.counts.south).toEqual([]);
  expect(views[1]!.counts).toEqual({ east: [1, 5, 9], south: [2, 6, 10], west: [3, 7], north: [4, 8] });
});
