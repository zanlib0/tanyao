import { expect, test } from 'vitest';
import { askAgain, DRILL_SETS, type DrillSet } from './drill';
import { createRandom } from './random';
import { tileName } from './names';

test('the sets are the characters, the dragons and the winds', () => {
  expect(Object.values<DrillSet>(DRILL_SETS).map(({ tiles }) => tiles.map(({ meaning }) => meaning))).toEqual([
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    ['White', 'Green', 'Red'],
    ['East', 'South', 'West', 'North'],
  ]);
  for (const { kind, meaning } of Object.values<DrillSet>(DRILL_SETS).flatMap(({ tiles }) => tiles)) {
    expect(tileName(kind)).toContain(`(${meaning})`);
  }
});

test('a missed question comes back later, never straight away', () => {
  const random = createRandom(1);
  const places = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const left = askAgain(['a', 'b', 'c', 'd', 'e'], random);
    expect(left.filter((item) => item !== 'a')).toEqual(['b', 'c', 'd', 'e']);
    places.add(left.indexOf('a'));
  }
  expect([...places].sort()).toEqual([2, 3, 4]);
  expect(askAgain(['a', 'b'], random)).toEqual(['b', 'a']);
  expect(askAgain(['a'], random)).toEqual(['a']);
});
