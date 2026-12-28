import { describe, expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { parseTiles } from './notation';
import { DORA_EXAMPLES, DRAGON_DORA_ORDER, EFFICIENCY_EXAMPLES, exampleHand, shapeHelp, THIRTEEN_ORPHANS_EXAMPLE, WIND_DORA_EXAMPLE, WIND_EXAMPLE, SEVEN_PAIRS_EXAMPLE, shapeExample, YAKU_REFERENCE, yakuExample, yakuExplanation } from './reference';
import { doraFromIndicator } from './tiles';
import { scoreHand, YAKU_RULES } from './scoring';
import { isComplete } from './analysis';


test('there are four levels', () => {
  expect(LEVELS.map((level) => level.id)).toEqual(['baby', 'junior', 'family', 'riichi']);
});

test.each(LEVELS)('$name has a rule and a reference entry for each of its yaku', (level) => {
  for (const id of level.yaku) {
    expect(YAKU_RULES[id]).toBeDefined();
    expect(YAKU_REFERENCE[id]).toBeDefined();
  }
});

describe.each(LEVELS)('the $name examples', (level) => {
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
      seat: id === 'chiihou' || id === 'yakuhai-seat-wind' ? ('south' as const) : ('east' as const),
    };
    const has = (selfDrawn: boolean) =>
      scoreHand(hand, tiles[0]!, { selfDrawn, ...circumstance }, level)!
        .yaku.map((yaku) => yaku.id)
        .includes(id);
    expect(has(true) || has(false)).toBe(true);
  });
});

test('the dragons are shown in the order dora runs through them', () => {
  const order = parseTiles(DRAGON_DORA_ORDER);
  expect(order).toHaveLength(4);
  expect(order.at(-1)).toBe(order[0]);
  order.slice(1).forEach((dora, at) => expect(doraFromIndicator(order[at]!)).toBe(dora));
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

test.each(LEVELS)('the $name efficiency examples are helped by what the review would count', (level) => {
  expect(EFFICIENCY_EXAMPLES.map(({ shape }) => [shape, shapeHelp(level, shape)])).toEqual([
    ['45s', { useful: ['3s', '6s'], upTo: 8 }],
    ['46s', { useful: ['5s'], upTo: 4 }],
    ['12s', { useful: ['3s'], upTo: 4 }],
  ]);
});

test('a level without winds explains its yaku without them', () => {
  for (const level of LEVELS.filter((one) => one.seats.length === 1)) {
    for (const id of level.yaku) {
      expect(yakuExplanation(level, id)).not.toMatch(/\b(east|south|west|north|wind|seat|honour)/i);
    }
  }
  expect(yakuExplanation(getLevel('riichi'), 'tenhou')).toContain('East');
});
