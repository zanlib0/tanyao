/** The payments are checked against the standard score tables, written out here by hand. */
import { expect, test } from 'vitest';
import { basePoints } from './fu';
import {
  dealFuPoints,
  fewestHan,
  fuChoices,
  hanChoices,
  paidFor,
  POINTS_EXAMPLES,
  possibleHand,
  shareMethod,
  type FuPoints,
} from './fuPoints';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { createRandom } from './random';
import { scoreHand } from './scoring';
import { WIND_TILES, type TileKind, type Wind } from './tiles';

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

const DEALT_FU = [20, 25, 30, 40, 50] as const;
const ALL_FU = [20, 25, 30, 40, 50, 60, 70] as const;
const ALL_HAN = [1, 2, 3, 4, 5, 6, 8, 11, 13];
const HAN_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
const SEATS = Object.keys(WIND_TILES) as Wind[];
const WAYS: readonly FuPoints['won'][] = ['ron', 'self-draw'];

function reachableHands(fus: readonly number[]): FuPoints[] {
  const hands: FuPoints[] = [];
  for (const fu of fus) {
    for (const won of WAYS) {
      const minHan = fewestHan(fu, won);
      if (minHan === null) continue;
      for (const han of HAN_VALUES) {
        if (han < minHan) continue;
        for (const seat of SEATS) hands.push({ fu, han, seat, won });
      }
    }
  }
  return hands;
}

const SAMPLE_ROUNDS = 400;
let cachedRounds: FuPoints[][] | undefined;
const dealtRounds = (): readonly FuPoints[][] =>
  (cachedRounds ??= Array.from({ length: SAMPLE_ROUNDS }, (_, seed) => dealFuPoints(createRandom(seed))));

test('every payment is the one in the standard tables', () => {
  const mismatches: string[] = [];
  for (const hand of reachableHands(DEALT_FU)) {
    const actual = paidFor(hand).map(({ points }) => points);
    const expected = tableAmounts(hand);
    if (actual.join() !== expected.join()) {
      mismatches.push(`${JSON.stringify(hand)}: got [${actual}], expected [${expected}]`);
    }
  }
  expect(mismatches).toEqual([]);
});

test('no question has fu and han that a closed hand cannot have', () => {
  const seen = new Map<string, FuPoints>();
  for (const hand of dealtRounds().flat()) {
    seen.set(`${hand.fu}/${hand.han} ${hand.won}`, hand);
  }
  for (const { fu, han, won } of seen.values()) {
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
  const rounds = dealtRounds();
  for (const round of rounds) {
    if (round.length !== 10) expect(round).toHaveLength(10);
    const ids = new Set(round.map(({ fu, han, seat, won }) => [fu, han, seat === 'east', won].join()));
    if (ids.size !== 10) expect(ids.size).toBe(10);
    const usual = round.filter(({ fu, han }) => (fu === 30 || fu === 40) && han < 5).length;
    if (usual < 6) expect(usual).toBeGreaterThanOrEqual(6);
    const limits = round.filter(({ han }) => han >= 5).length;
    if (limits !== 2) expect(limits).toBe(2);
    for (const won of WAYS) {
      if (!round.some((hand) => hand.won === won && hand.seat === 'east')) {
        expect(round.some((hand) => hand.won === won && hand.seat === 'east')).toBe(true);
      }
      if (!round.some((hand) => hand.won === won && hand.seat !== 'east')) {
        expect(round.some((hand) => hand.won === won && hand.seat !== 'east')).toBe(true);
      }
    }
  }
  expect(rounds).toHaveLength(SAMPLE_ROUNDS);
});

test('every row of the tables turns up, in every way it can be won', () => {
  const dealt = dealtRounds().flat();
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
  const mismatches: string[] = [];
  for (const hand of reachableHands(ALL_FU)) {
    const steps = shareMethod(hand);
    const { name, lines } = steps.at(-1)!;
    // With nothing to round, the shares collected are the payments.
    const paid = (name === 'Collect the shares' && hand.won === 'ron' ? lines.slice(1) : lines).map((line) =>
      Number(/[\d,]+(?=( each)?$)/.exec(line)![0].replaceAll(',', '')),
    );
    const expected = paidFor(hand).map(({ points }) => points);
    if (paid.join() !== expected.join()) {
      mismatches.push(`${JSON.stringify(hand)}: got [${paid}], expected [${expected}]`);
    }
  }
  expect(mismatches).toEqual([]);
});

test.each<[string, FuPoints, string[]]>([
  [
    'not East by ron',
    { fu: 30, han: 1, seat: 'south', won: 'ron' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240 (one share)',
      'Collect the shares: East owes 2 shares, others 1 each / Discarder pays all 4 shares: 960',
      'Round up to the next 100: Discarder pays 1,000',
    ],
  ],
  [
    'East by ron',
    { fu: 30, han: 1, seat: 'east', won: 'ron' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240 (one share)',
      'Collect the shares: Others owe East 2 shares each / Discarder pays all 6 shares: 1,440',
      'Round up to the next 100: Discarder pays 1,500',
    ],
  ],
  [
    'a capped hand by tsumo',
    { fu: 70, han: 3, seat: 'south', won: 'self-draw' },
    [
      'Start with the fu: 70',
      'Double twice for free: 140, 280',
      'Double once per han: 560, 1,120, 2,240, capped at 2,000 (mangan)',
      'Collect the shares: East pays 2 shares: 4,000 / Others pay 1 share each: 2,000',
    ],
  ],
  [
    'tsumo, not East',
    { fu: 30, han: 1, seat: 'west', won: 'self-draw' },
    [
      'Start with the fu: 30',
      'Double twice for free: 60, 120',
      'Double once per han: 240 (one share)',
      'Collect the shares: East pays 2 shares: 480 / Others pay 1 share each: 240',
      'Round up to the next 100: East pays 500 / Others pay 300 each',
    ],
  ],
  [
    'tsumo as East',
    { fu: 40, han: 1, seat: 'east', won: 'self-draw' },
    [
      'Start with the fu: 40',
      'Double twice for free: 80, 160',
      'Double once per han: 320 (one share)',
      'Collect the shares: Others pay 2 shares each: 640',
      'Round up to the next 100: Others pay 700 each',
    ],
  ],
  [
    'a limit',
    { fu: 25, han: 6, seat: 'south', won: 'ron' },
    [
      'From 5 han, ignore fu: Haneman (6 han), one share is 3,000',
      'Collect the shares: East owes 2 shares, others 1 each / Discarder pays all 4 shares: 12,000',
    ],
  ],
  [
    'a yakuman',
    { fu: 30, han: 13, seat: 'east', won: 'self-draw' },
    [
      'From 5 han, ignore fu: Yakuman (13 han), one share is 8,000',
      'Collect the shares: Others pay 2 shares each: 16,000',
    ],
  ],
])('the steps of %s', (_, hand, steps) => {
  expect(told(hand)).toEqual(steps);
});

test.each<[FuPoints['won'], number, readonly number[]]>([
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

test('the worked examples contrast a near-mangan hand with one that reaches the cap', () => {
  const { nearMangan, manganCap } = POINTS_EXAMPLES;
  expect(basePoints(nearMangan.fu, nearMangan.han, 0)).toEqual({ points: 1920, limit: null });
  expect(paidFor(nearMangan)).toEqual([{ payer: 'discarder', points: 7700 }]);
  expect(told(nearMangan)).toEqual([
    'Start with the fu: 30',
    'Double twice for free: 60, 120',
    'Double once per han: 240, 480, 960, 1,920 (one share)',
    'Collect the shares: East owes 2 shares, others 1 each / Discarder pays all 4 shares: 7,680',
    'Round up to the next 100: Discarder pays 7,700',
  ]);

  expect(basePoints(manganCap.fu, manganCap.han, 0)).toEqual({ points: 2000, limit: 'mangan' });
  expect(paidFor(manganCap)).toEqual([{ payer: 'discarder', points: 8000 }]);
  expect(told(manganCap)).toEqual([
    'Start with the fu: 40',
    'Double twice for free: 80, 160',
    'Double once per han: 320, 640, 1,280, 2,560, capped at 2,000 (mangan)',
    'Collect the shares: East owes 2 shares, others 1 each / Discarder pays all 4 shares: 8,000',
  ]);
});

test('mental-math shortcuts: doubling fu equals adding 1 han, and 5+ han starts at the limit share', () => {
  for (const seat of SEATS) {
    for (const won of WAYS) {
      expect(paidFor({ fu: 60, han: 2, seat, won })).toEqual(paidFor({ fu: 30, han: 3, seat, won }));
      expect(paidFor({ fu: 40, han: 2, seat, won })).toEqual(paidFor({ fu: 20, han: 3, seat, won }));
    }
  }
  for (const han of [5, 6, 8, 11, 13]) {
    const steps = shareMethod({ fu: 30, han, seat: 'south', won: 'self-draw' });
    expect(steps).toHaveLength(2);
    expect(steps[0]!.name).toBe('From 5 han, ignore fu');
    expect(steps[1]!.name).toBe('Collect the shares');
  }
});
