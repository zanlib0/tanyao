import { expect, test } from 'vitest';
import { getLevel, isLevelId, LEVELS } from './levels';
import { buildTiles, deadWallSizes } from './wall';

// Section 2 of the requirements, column by column.
test.each([
  // id, tiles, hand, melds, seven pairs, orphans, seats, East, West, dora, kan, kan dora, opponents, scoring
  ['baby', 108, 10, 3, false, false, 1, 30, 30, false, false, false, 0, 'han'],
  ['junior', 120, 13, 4, true, false, 1, 30, 30, true, false, false, 0, 'han'],
  ['family', 120, 13, 4, true, false, 1, 30, 30, true, true, false, 0, 'han'],
  ['riichi', 136, 13, 4, true, true, 4, 18, 17, true, true, true, 3, 'fu'],
] as const)('%s', (id, tiles, hand, melds, pairs, orphans, seats, east, west, dora, kan, kanDora, opponents, scoring) => {
  const level = getLevel(id);
  expect(buildTiles(level)).toHaveLength(tiles);
  expect(level).toMatchObject({
    handSize: hand,
    melds,
    sevenPairs: pairs,
    thirteenOrphans: orphans,
    riichi: true,
    dora,
    closedKan: kan,
    kanDora,
    opponents,
    scoring,
  });
  expect(level.seats).toHaveLength(seats);
  expect(level.draws).toEqual({ east, south: east, west, north: west });
});

test('four levels in order, found by id', () => {
  expect(LEVELS.map((level) => level.number)).toEqual([1, 2, 3, 4]);
  expect(isLevelId('riichi')).toBe(true);
  expect(isLevelId('expert')).toBe(false);
});

test('each level keeps the yaku of the one before and lists none twice', () => {
  LEVELS.forEach((level, i) => {
    expect(new Set(level.yaku).size).toBe(level.yaku.length);
    for (const yaku of LEVELS[i - 1]?.yaku ?? []) expect(level.yaku).toContain(yaku);
  });
  // Section 4: 3 in Baby; 8 more in Junior; 11 and 6 yakuman more in Family; 10 more with winds.
  expect(LEVELS.map((level) => level.yaku.length)).toEqual([3, 11, 28, 38]);
});

test('the dead wall', () => {
  expect(LEVELS.map(deadWallSizes)).toEqual([
    { replacements: 0, indicators: 0 },
    { replacements: 0, indicators: 1 },
    { replacements: 4, indicators: 1 },
    { replacements: 4, indicators: 5 },
  ]);
});
