import { expect, test } from 'vitest';
import { askAgain, DRILL_SETS, type DrillSet } from './drill';
import { createRandom } from './random';
import { tileName } from './names';

test('every drill tile has a unique kind and its meaning matches its tile name', () => {
  const sets = Object.values<DrillSet>(DRILL_SETS);
  expect(sets.length).toBeGreaterThan(0);
  for (const { tiles } of sets) {
    expect(tiles.length).toBeGreaterThan(0);
    expect(new Set(tiles.map(({ kind }) => kind)).size).toBe(tiles.length);
    for (const { kind, meaning } of tiles) {
      expect(tileName(kind)).toContain(`(${meaning})`);
    }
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
