import { describe, expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { parseTiles } from './notation';
import { DORA_EXAMPLES, SEVEN_PAIRS_EXAMPLE, shapeExample, YAKU_REFERENCE, yakuExample } from './reference';
import { doraFromIndicator } from './tiles';
import { scoreHand, YAKU_RULES } from './scoring';
import { isComplete } from './analysis';

const available = LEVELS.filter((level) => level.available);

test('only finished levels can be chosen', () => {
  expect(available.map((level) => level.id)).toEqual(['baby', 'junior', 'family']);
});

test.each(available)('$name has a rule and a reference entry for each of its yaku', (level) => {
  for (const id of level.yaku) {
    expect(YAKU_RULES[id]).toBeDefined();
    expect(YAKU_REFERENCE[id]).toBeDefined();
  }
});

describe.each(available)('the $name examples', (level) => {
  test.each(level.yaku)('for %s has it', (id) => {
    const tiles = parseTiles(yakuExample(level, id));
    // Only the yaku's own circumstance, or Tenhou and the like would stand alone over it.
    const circumstance = {
      riichi: true,
      doubleRiichi: id === 'double-riichi',
      ippatsu: id === 'ippatsu',
      haitei: id === 'haitei',
      rinshan: id === 'rinshan',
      firstDraw: id === 'tenhou',
      seat: 'east' as const,
    };
    const has = (selfDrawn: boolean) =>
      scoreHand({ concealed: tiles }, tiles[0]!, { selfDrawn, ...circumstance }, level)!
        .yaku.map((yaku) => yaku.id)
        .includes(id);
    expect(has(true) || has(false)).toBe(true);
  });
});

test('the dora examples name the next tile', () => {
  for (const [indicator, dora] of DORA_EXAMPLES) expect(doraFromIndicator(indicator)).toBe(dora);
  expect(isComplete({ concealed: parseTiles(SEVEN_PAIRS_EXAMPLE) }, getLevel('junior'))).toBe(true);
});

test.each(LEVELS)('the $name shape example is a complete hand', (level) => {
  expect(isComplete({ concealed: parseTiles(shapeExample(level)) }, level)).toBe(true);
});
