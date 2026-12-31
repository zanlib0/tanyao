import { expect, test } from 'vitest';
import { isLevelId, LEVELS } from './levels';
import { COPIES_PER_KIND } from './tiles';
import { buildTiles, deadWallSizes } from './wall';

test('four levels in order, found by id', () => {
  expect(LEVELS.map((level) => level.number)).toEqual([1, 2, 3, 4]);
  expect(isLevelId('riichi')).toBe(true);
  expect(isLevelId('expert')).toBe(false);
});

test('each level builds four copies per kind with matching dead wall flags', () => {
  for (const level of LEVELS) {
    expect(buildTiles(level)).toHaveLength(level.kinds.length * COPIES_PER_KIND);
    const dead = deadWallSizes(level);
    expect(dead.replacements > 0).toBe(level.closedKan);
    expect(dead.indicators > 0).toBe(level.dora);
    if (level.kanDora) expect(dead.indicators).toBeGreaterThan(1);
    expect(level.draws.east).toBe(level.draws.south);
    expect(level.draws.west).toBe(level.draws.north);
    expect(level.draws.east).toBeGreaterThanOrEqual(level.draws.west);
  }
});

test('each level keeps the yaku of the one before, grows strictly, and lists none twice', () => {
  LEVELS.forEach((level, i) => {
    expect(new Set(level.yaku).size).toBe(level.yaku.length);
    const prev = LEVELS[i - 1]?.yaku ?? [];
    for (const yaku of prev) expect(level.yaku).toContain(yaku);
    expect(level.yaku.length).toBeGreaterThan(prev.length);
  });
});
