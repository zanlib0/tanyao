import { describe, expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { parseTiles } from './notation';
import { DORA_EXAMPLES, exampleHand, THIRTEEN_ORPHANS_EXAMPLE, WIND_DORA_EXAMPLE, WIND_EXAMPLE, SEVEN_PAIRS_EXAMPLE, shapeExample, YAKU_REFERENCE, yakuExample } from './reference';
import { doraFromIndicator } from './tiles';
import { scoreHand, YAKU_RULES } from './scoring';
import { isComplete } from './analysis';

const available = LEVELS.filter((level) => level.available);

test('only finished levels can be chosen', () => {
  expect(available.map((level) => level.id)).toEqual(['baby', 'junior', 'family', 'riichi', 'riichi-fu']);
});

test.each(available)('$name has a rule and a reference entry for each of its yaku', (level) => {
  for (const id of level.yaku) {
    expect(YAKU_RULES[id]).toBeDefined();
    expect(YAKU_REFERENCE[id]).toBeDefined();
  }
});

describe.each(available)('the $name examples', (level) => {
  test.each(level.yaku)('for %s has it', (id) => {
    const hand = exampleHand(yakuExample(level, id));
    const tiles = hand.concealed;
    // Only the yaku's own circumstance, or Tenhou and the like would stand alone over it.
    const circumstance = {
      riichi: true,
      doubleRiichi: id === 'double-riichi',
      ippatsu: id === 'ippatsu',
      haitei: id === 'haitei',
      rinshan: id === 'rinshan',
      firstDraw: id === 'tenhou' || id === 'chiihou',
      seat: id === 'chiihou' ? ('south' as const) : ('east' as const),
    };
    const has = (selfDrawn: boolean) =>
      scoreHand(hand, tiles[0]!, { selfDrawn, ...circumstance }, level)!
        .yaku.map((yaku) => yaku.id)
        .includes(id);
    expect(has(true) || has(false)).toBe(true);
  });
});

test('the dora examples name the next tile', () => {
  for (const [indicator, dora] of [...DORA_EXAMPLES, WIND_DORA_EXAMPLE]) {
    expect(doraFromIndicator(indicator)).toBe(dora);
  }
  const orphans = exampleHand(THIRTEEN_ORPHANS_EXAMPLE);
  expect(isComplete(orphans, getLevel('riichi'))).toBe(true);
  expect(WIND_EXAMPLE).toBe('1234z');
  expect(isComplete({ concealed: parseTiles(SEVEN_PAIRS_EXAMPLE) }, getLevel('junior'))).toBe(true);
});

test.each(LEVELS)('the $name shape example is a complete hand', (level) => {
  expect(isComplete({ concealed: parseTiles(shapeExample(level)) }, level)).toBe(true);
});
