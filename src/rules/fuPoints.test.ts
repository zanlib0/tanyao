/** The payments are checked against the standard score tables, written out here by hand. */
import { expect, test } from 'vitest';
import { explainPayment } from './fu';
import {
  CHART_FU,
  CHART_HAN,
  chartPlace,
  dealFuPoints,
  fewestHan,
  fuChoices,
  GUIDE_SELF_DRAW,
  hanChoices,
  paidFor,
  possibleHand,
  ronPoints,
  scoreOfPoints,
  type FuPoints,
} from './fuPoints';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { createRandom } from './random';
import { scoreHand } from './scoring';
import type { TileKind } from './tiles';

/** By `fu/han`, 1 to 4 han: Ron, Ron as East, then a self-draw: East and the others. As East all pay the third. */
const TABLE: Record<string, readonly [number, number, number, number]> = {
  '20/2': [1300, 2000, 700, 400],
  '20/3': [2600, 3900, 1300, 700],
  '20/4': [5200, 7700, 2600, 1300],
  '25/2': [1600, 2400, 800, 400],
  '25/3': [3200, 4800, 1600, 800],
  '25/4': [6400, 9600, 3200, 1600],
  '30/1': [1000, 1500, 500, 300],
  '30/2': [2000, 2900, 1000, 500],
  '30/3': [3900, 5800, 2000, 1000],
  '30/4': [7700, 11600, 3900, 2000],
  '40/1': [1300, 2000, 700, 400],
  '40/2': [2600, 3900, 1300, 700],
  '40/3': [5200, 7700, 2600, 1300],
  '40/4': [8000, 12000, 4000, 2000],
  '50/1': [1600, 2400, 800, 400],
  '50/2': [3200, 4800, 1600, 800],
  '50/3': [6400, 9600, 3200, 1600],
  '50/4': [8000, 12000, 4000, 2000],
};
const LIMIT_TABLE: Record<number, readonly [number, number, number, number]> = {
  5: [8000, 12000, 4000, 2000],
  6: [12000, 18000, 6000, 3000],
  7: [12000, 18000, 6000, 3000],
  8: [16000, 24000, 8000, 4000],
  9: [16000, 24000, 8000, 4000],
  10: [16000, 24000, 8000, 4000],
  11: [24000, 36000, 12000, 6000],
  12: [24000, 36000, 12000, 6000],
  13: [32000, 48000, 16000, 8000],
};

const rowOf = ({ fu, han }: FuPoints) => (han >= 5 ? LIMIT_TABLE[han] : TABLE[`${fu}/${han}`])!;

function tableAmounts(hand: FuPoints): number[] {
  const [ron, ronEast, east, others] = rowOf(hand);
  if (hand.won === 'ron') return [hand.seat === 'east' ? ronEast : ron];
  return hand.seat === 'east' ? [east] : [east, others];
}

const rounds = Array.from({ length: 2000 }, (_, seed) => dealFuPoints(createRandom(seed)));
const dealt = rounds.flat();

test('every payment is the one in the standard tables', () => {
  for (const hand of dealt) {
    expect(paidFor(hand).map(({ points }) => points), JSON.stringify(hand)).toEqual(tableAmounts(hand));
  }
});

test('the chart to memorise is the one in the issue', () => {
  expect(CHART_HAN.map((han) => CHART_FU.map((fu) => ronPoints(fu, han, 'south')))).toEqual([
    [1000, 1300, 1600],
    [2000, 2600, 3200],
    [3900, 5200, 6400],
    [7700, 8000, 8000],
  ]);
  expect(paidFor(GUIDE_SELF_DRAW).map(({ points }) => points)).toEqual([2000, 1000]);
});

test('no question has fu and han that a closed hand cannot have', () => {
  for (const hand of dealt) {
    const { fu, han, won } = hand;
    expect([20, 25, 30, 40, 50]).toContain(fu);
    expect(han).toBeGreaterThanOrEqual(1);
    if (fu === 20) {
      expect(won).toBe('self-draw');
      expect(han).toBeGreaterThanOrEqual(2);
    }
    if (fu === 25) expect(han).toBeGreaterThanOrEqual(won === 'ron' ? 2 : 3);
  }
});

// Dora can add any number of han to these.
test.each<[number, FuPoints['won'], number, string, TileKind, boolean, TileKind?]>([
  [20, 'self-draw', 2, '234m567m345p789s22p', '2m', false],
  [25, 'self-draw', 3, '2277s115588p44m66z', '6z', false],
  [25, 'ron', 2, '2277s115588p44m66z', '6z', false],
  [30, 'self-draw', 1, '234m567m345p789s55z', '2m', false],
  [30, 'ron', 1, '234m567m345p789s22p', '2m', false],
  [40, 'self-draw', 1, '111m567m345p789s55z', '6m', false],
  [40, 'ron', 1, '234m567m345p789s55z', '2m', true],
  [50, 'self-draw', 1, '111m999p345p678s55z', '4p', false],
  [50, 'ron', 1, '111m999p345p678s55z', '3p', true],
  [60, 'self-draw', 1, '345p678s234s22p', '2s', false, '1m'],
  [60, 'ron', 1, '111m999p345p999s55z', '9s', true],
  [70, 'self-draw', 1, '999p345p678s22p', '3p', false, '1m'],
  [70, 'ron', 1, '345p678s234s22p', '2s', true, '1m'],
])('%i fu by %s can have as few as %i han', (fu, won, han, tiles, winning, riichi, kan) => {
  const context = { selfDrawn: won === 'self-draw', riichi, seat: 'south' } as const;
  const hand = { concealed: parseTiles(tiles), kans: kan ? [kan] : [] };
  const score = scoreHand(hand, winning, context, getLevel('riichi'))!;
  expect(score).toMatchObject({ han, fu: { total: fu } });
  expect(fewestHan(fu, won)).toBe(han);
});

test('a round is ten different questions, mostly 30 and 40 fu with 1 to 4 han', () => {
  for (const round of rounds) {
    expect(round).toHaveLength(10);
    const ids = round.map(({ fu, han, seat, won }) => [fu, han, seat === 'east', won].join());
    expect(new Set(ids).size).toBe(10);
    expect(round.filter(({ fu, han }) => (fu === 30 || fu === 40) && han < 5).length).toBeGreaterThanOrEqual(6);
    expect(round.filter(({ han }) => han >= 5)).toHaveLength(2);
    for (const won of ['ron', 'self-draw']) {
      expect(round.some((hand) => hand.won === won && hand.seat === 'east')).toBe(true);
      expect(round.some((hand) => hand.won === won && hand.seat !== 'east')).toBe(true);
    }
  }
});

test('every row of the tables turns up, in every way it can be won', () => {
  const seen = new Set(dealt.map(({ fu, han, seat, won }) => `${han < 5 ? fu : 'any'}/${han} ${seat === 'east'} ${won}`));
  const rows = [...Object.keys(TABLE), ...Object.keys(LIMIT_TABLE).map((han) => `any/${han}`)];
  const ways = [true, false].flatMap((east) => [`${east} ron`, `${east} self-draw`]);
  const impossible = (id: string) => /^20.*ron$|^25\/2 .*self-draw$/.test(id);
  const all = rows.flatMap((row) => ways.map((way) => `${row} ${way}`)).filter((id) => !impossible(id));
  expect([...seen].sort()).toEqual(all.sort());
  expect(new Set(dealt.map(({ seat }) => seat)).size).toBe(4);
});

test('the place in the chart leads to the payment', () => {
  for (const hand of dealt) {
    const { east, fu, han, steps } = chartPlace(hand);
    const inChart = ronPoints(fu ?? 0, han, east ? 'east' : 'south');
    const paid = paidFor(hand).map(({ points }) => points);
    expect(fu === null).toBe(hand.han >= 5);
    if (fu !== null) expect(CHART_FU).toContain(fu);
    if (hand.won === 'ron') expect(paid).toEqual([inChart]);
    // Halving the rounded amount of the chart gives the same as the formula.
    else {
      expect(steps.join()).toContain(` ${inChart}`);
      expect(steps.slice(-paid.length).map((step) => Number(/\d+$/.exec(step)![0]))).toEqual(paid);
    }
    const calculated = explainPayment(scoreOfPoints(hand), hand.seat).slice(1);
    expect(calculated.map((step) => Number(/\d+$/.exec(step)![0]))).toEqual(paid);
  }
});

test.each<[string, FuPoints, ReturnType<typeof chartPlace>]>([
  ['Ron', { fu: 30, han: 4, seat: 'west', won: 'ron' }, { east: false, fu: 30, han: 4, steps: [] }],
  ['Ron as East', { fu: 40, han: 2, seat: 'east', won: 'ron' }, { east: true, fu: 40, han: 2, steps: [] }],
  [
    '25 fu',
    { fu: 25, han: 3, seat: 'east', won: 'ron' },
    { east: true, fu: 50, han: 2, steps: ['25 fu with 3 han pays like 50 with 2: 4800'] },
  ],
  [
    '20 fu',
    { fu: 20, han: 3, seat: 'south', won: 'self-draw' },
    {
      east: false,
      fu: 40,
      han: 2,
      steps: [
        '20 fu with 3 han pays like 40 with 2: 2600',
        'East pays half of 2600: 1300',
        'Others pay a quarter: 650, rounded up to 700',
      ],
    },
  ],
  [
    'a limit as East',
    { fu: 30, han: 7, seat: 'east', won: 'self-draw' },
    { east: false, fu: null, han: 6, steps: ['Everyone pays half of 12000: 6000'] },
  ],
])('the place of %s', (_, hand, place) => {
  expect(chartPlace(hand)).toEqual(place);
});

const ALL_FU = [20, 25, 30, 40, 50, 60, 70];
const ALL_HAN = [1, 2, 3, 4, 5, 6, 8, 11, 13];

test.each<[FuPoints['won'], number, number[]]>([
  ['self-draw', 1, [30, 40, 50, 60, 70]],
  ['self-draw', 2, [20, 30, 40, 50, 60, 70]],
  ['self-draw', 3, ALL_FU],
  ['self-draw', 4, ALL_FU],
  ['self-draw', 5, []],
  ['self-draw', 13, []],
  ['ron', 1, [30, 40, 50, 60, 70]],
  ['ron', 2, [25, 30, 40, 50, 60, 70]],
  ['ron', 4, [25, 30, 40, 50, 60, 70]],
  ['ron', 5, []],
])('by %s with %i han, the fu to choose from are %j', (won, han, fu) => {
  expect(fuChoices({ han, won })).toEqual(fu);
});

test.each<[FuPoints['won'], number, number, number[]]>([
  ['self-draw', 20, 2, ALL_HAN.slice(1)],
  ['self-draw', 25, 3, ALL_HAN.slice(2)],
  ['self-draw', 30, 1, ALL_HAN],
  ['ron', 25, 2, ALL_HAN.slice(1)],
  ['ron', 70, 1, ALL_HAN],
  // The fu were given up at 5 han, so they rule nothing out.
  ['self-draw', 25, 5, ALL_HAN],
])('by %s with %i fu and %i han, the han to choose from are %j', (won, fu, han, choices) => {
  expect(hanChoices({ fu, han, won })).toEqual(choices);
});

test('no choice leads from a hand that can be to one that cannot', () => {
  const start: FuPoints = { fu: 30, han: 3, seat: 'south', won: 'self-draw' };
  const id = ({ fu, han, won }: FuPoints) => `${fu}/${han} ${won}`;
  const reached = new Map([[id(start), start]]);
  // A Map also goes over what is added on the way.
  for (const hand of reached.values()) {
    const { fu, han, won } = hand;
    if (han < 5) {
      expect(han, id(hand)).toBeGreaterThanOrEqual(fewestHan(fu, won) ?? Infinity);
      expect(fuChoices(hand), id(hand)).toContain(fu);
    }
    expect(hanChoices(hand), id(hand)).toContain(han);
    for (const next of [
      ...fuChoices(hand).map((other) => ({ ...hand, fu: other })),
      ...hanChoices(hand).map((other) => ({ ...hand, han: other })),
      { ...hand, won: won === 'ron' ? 'self-draw' : 'ron' } as const,
    ]) {
      const possible = possibleHand(next);
      // Only the fu give way.
      expect({ ...possible, fu: 0 }).toEqual({ ...next, fu: 0 });
      reached.set(id(possible), possible);
    }
  }
  // Every one that can be, up to 4 han, is reached.
  const upTo4 = [...reached.values()].filter(({ han }) => han < 5);
  expect(upTo4).toHaveLength(2 * 5 * 4 + 3 + 2 + 3);
});

test('a hand that cannot be won the other way has 30 fu instead', () => {
  const hand = { seat: 'south' } as const;
  expect(possibleHand({ ...hand, fu: 20, han: 2, won: 'ron' }).fu).toBe(30);
  expect(possibleHand({ ...hand, fu: 25, han: 2, won: 'self-draw' }).fu).toBe(30);
  expect(possibleHand({ ...hand, fu: 25, han: 3, won: 'self-draw' }).fu).toBe(25);
});

test('a round follows from its seed', () => {
  expect(dealFuPoints(createRandom(7))).toEqual(dealFuPoints(createRandom(7)));
  expect(dealFuPoints(createRandom(7))).not.toEqual(dealFuPoints(createRandom(8)));
});
