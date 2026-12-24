import { expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { parseTiles } from './notation';
import { shapeExample, YAKU_REFERENCE } from './reference';
import { scoreHand, YAKU_RULES } from './scoring';
import { isComplete } from './analysis';

const available = LEVELS.filter((level) => level.available);

test('only finished levels can be chosen', () => {
  expect(available.map((level) => level.id)).toEqual(['baby']);
});

test.each(available)('$name has a rule and a reference entry for each of its yaku', (level) => {
  for (const id of level.yaku) {
    expect(YAKU_RULES[id]).toBeDefined();
    expect(YAKU_REFERENCE[id]).toBeDefined();
  }
});

test.each(getLevel('baby').yaku)('the example for %s has it', (id) => {
  const level = getLevel('baby');
  const tiles = parseTiles(YAKU_REFERENCE[id]!.example);
  const score = scoreHand({ concealed: tiles }, tiles[0]!, { selfDrawn: true, riichi: true }, level);
  expect(score!.yaku.map((yaku) => yaku.id)).toContain(id);
});

test.each(LEVELS)('the $name shape example is a complete hand', (level) => {
  expect(isComplete({ concealed: parseTiles(shapeExample(level)) }, level)).toBe(true);
});
