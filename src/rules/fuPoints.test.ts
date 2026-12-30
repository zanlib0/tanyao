/** The payments are checked against the standard score tables, written out here by hand. */
import { expect, test } from 'vitest';
import {
  dealFuPoints,
  fewestHan,
  fuChoices,
  hanChoices,
  paidFor,
  possibleHand,
  shareMethod,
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

const told = (hand: FuPoints) => shareMethod(hand).map(({ name, lines }) => `${name}: ${lines.join(' / ')}`);

test('the method ends in the payments of every question', () => {
  for (const hand of dealt) {
    const steps = shareMethod(hand);
    const { name, lines } = steps.at(-1)!;
    // With nothing to round, the shares collected are the payments.
    const paid = (name === 'Collect the shares' && hand.won === 'ron' ? lines.slice(1) : lines).map((line) =>
      Number(/[\d,]+(?=( each)?$)/.exec(line)![0].replaceAll(',', '')),
    );
    expect(paid, JSON.stringify(hand)).toEqual(paidFor(hand).map(({ points }) => points));
  }
});

test.each<[string, FuPoints, string[]]>([
  [
    'not East by Ron',
    { fu: 30, han: 1, seat: 'south', won: 'ron' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240. This is one share',
      'Collect the shares: East owes 2 shares, the others 1 each / Discarder pays all 4: 960',
      'Round up to the next 100: 1,000',
    ],
  ],
  [
    'East by Ron',
    { fu: 30, han: 1, seat: 'east', won: 'ron' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240. This is one share',
      'Collect the shares: Each of the others owes East 2 shares / Discarder pays all 6: 1,440',
      'Round up to the next 100: 1,500',
    ],
  ],
  [
    'a capped hand by Tsumo',
    { fu: 70, han: 3, seat: 'south', won: 'self-draw' },
    [
      'Start with the fu: 70',
      'Double twice for free: 140, 280',
      'Double once per han: 560, 1,120, 2,240. A share stops at 2,000: a mangan',
      'Collect the shares: East pays 2 shares: 4,000 / Others pay 1 share each: 2,000',
    ],
  ],
  [
    'Tsumo, not East',
    { fu: 30, han: 1, seat: 'west', won: 'self-draw' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240. This is one share',
      'Collect the shares: East pays 2 shares: 480 / Others pay 1 share each: 240',
      'Round up to the next 100: East pays 500 / Others pay 300 each',
    ],
  ],
  [
    'Tsumo as East',
    { fu: 40, han: 1, seat: 'east', won: 'self-draw' },
    [
      'Start with the fu: 40',
      'Double twice for free: 80, 160',
      'Double once per han: 320. This is one share',
      'Collect the shares: Each pays 2 shares: 640',
      'Round up to the next 100: Each pays 700',
    ],
  ],
  [
    'a limit',
    { fu: 25, han: 6, seat: 'south', won: 'ron' },
    [
      'From 5 han, fu do not count: Haneman, 6 han: a share of 3,000',
      'Collect the shares: East owes 2 shares, the others 1 each / Discarder pays all 4: 12,000',
    ],
  ],
  [
    'a yakuman',
    { fu: 30, han: 13, seat: 'east', won: 'self-draw' },
    ['From 5 han, fu do not count: Yakuman, 13 han: a share of 8,000', 'Collect the shares: Each pays 2 shares: 16,000'],
  ],
])('the steps of %s', (_, hand, steps) => {
  expect(told(hand)).toEqual(steps);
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
