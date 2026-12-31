import { describe, expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { parseTiles } from './notation';
import { DISCARD_CHOICE_EXAMPLE, DORA_EXAMPLES, EFFICIENCY_EXAMPLES, exampleHand, ONE_AWAY_EXAMPLE, shapeHelp, THIRTEEN_ORPHANS_EXAMPLE, WIND_DORA_EXAMPLE, SEVEN_PAIRS_EXAMPLE, shapeExample, YAKU_REFERENCE, yakuExample, yakuExplanation } from './reference';
import { doraFromIndicator } from './tiles';
import { openHan, scoreHand, YAKU_RULES } from './scoring';
import { isComplete } from './analysis';
import { distanceToReady, usefulKinds } from './distance';
import { usefulCount } from './strategy';


test('there are four levels', () => {
  expect(LEVELS.map((level) => level.id)).toEqual(['baby', 'junior', 'family', 'riichi']);
});

test.each(LEVELS)('$name has a rule, open han value, and reference entry for each of its yaku', (level) => {
  for (const id of level.yaku) {
    const rule = YAKU_RULES[id];
    expect(rule).toBeDefined();
    const open = openHan(rule!);
    expect(open === null || open > 0).toBe(true);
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

test('the dora examples name the next tile', () => {
  for (const [indicator, dora] of [...DORA_EXAMPLES, WIND_DORA_EXAMPLE]) {
    expect(doraFromIndicator(indicator)).toBe(dora);
  }
  const orphans = exampleHand(THIRTEEN_ORPHANS_EXAMPLE);
  expect(isComplete(orphans, getLevel('riichi'))).toBe(true);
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

test('the hand one tile from ready becomes ready with each useful tile, once its loose tile goes', () => {
  const baby = getLevel('baby');
  const held = parseTiles(ONE_AWAY_EXAMPLE.replaceAll(' ', ''));
  expect(held).toHaveLength(baby.handSize);
  expect(distanceToReady({ concealed: held }, baby)).toBe(1);
  const useful = usefulKinds({ concealed: held }, baby);
  expect(useful).toEqual(['9p', '2s', '6s', '9s']);
  for (const kind of useful) {
    expect(distanceToReady({ concealed: [...held.slice(0, -1), kind] }, baby)).toBe(0);
  }
});

test('only the two discards shown make the hand ready, and the first leaves twice the waits', () => {
  const baby = getLevel('baby');
  const { hand, choices } = DISCARD_CHOICE_EXAMPLE;
  const held = parseTiles(hand.replaceAll(' ', ''));
  expect(held).toHaveLength(baby.handSize + 1);
  const without = (kind: string) => held.filter((_, at) => at !== held.findIndex((one) => one === kind));
  const ready = [...new Set(held)].filter((kind) => distanceToReady({ concealed: without(kind) }, baby) === 0);
  expect(ready).toEqual(choices.map(({ discard }) => discard));
  const left = choices.map(({ discard, rest }) => {
    const concealed = parseTiles(rest.replaceAll(' ', ''));
    expect(concealed).toEqual(without(discard));
    return [usefulKinds({ concealed }, baby), usefulCount({ concealed }, baby)];
  });
  expect(left).toEqual([[['5s', '8s'], 8], [['5s'], 4]]);
});

test('a level without winds explains its yaku without them', () => {
  for (const level of LEVELS.filter((one) => one.seats.length === 1)) {
    for (const id of level.yaku) {
      expect(yakuExplanation(level, id)).not.toMatch(/\b(east|south|west|north|wind|seat|honour)/i);
    }
  }
  expect(yakuExplanation(getLevel('riichi'), 'tenhou')).toContain('East');
});
