/** Hands are counted here a second time, from the guide in issue #58, without the code under test. */
import { beforeAll, describe, expect, test } from 'vitest';
import {
  countFuHand,
  dealFuHands,
  layFuHand,
  tilesOfCall,
  type FuCallKinds,
  type FuHand,
  type FuHandCount,
} from './fuHands';
import { parseTiles } from './notation';
import { createRandom } from './random';
import type { TileKind, Wind } from './tiles';

const SEAT_TILES: Record<Wind, string> = { east: '1z', south: '2z', west: '3z', north: '4z' };
const RUNS = ['m', 'p', 's'].flatMap((suit) =>
  [1, 2, 3, 4, 5, 6, 7].map((low) => [low, low + 1, low + 2].map((rank) => `${rank}${suit}`)),
);
const outside = (tile: string) => /^[19]|z$/.test(tile);

/** Takes tiles out of a list, or gives null if they are not all there. */
function take(from: readonly string[], tiles: readonly string[]): string[] | null {
  const rest = [...from];
  for (const tile of tiles) {
    const at = rest.indexOf(tile);
    if (at < 0) return null;
    rest.splice(at, 1);
  }
  return rest;
}

/** Every set of groups the tiles split into, each group once in a fixed order. */
function split(tiles: readonly string[], groups: readonly string[][], from = 0): string[][][] {
  if (tiles.length === 0) return [[]];
  return groups.slice(from).flatMap((group, index) => {
    const rest = take(tiles, group);
    return rest ? split(rest, groups, from + index).map((others) => [group, ...others]) : [];
  });
}

interface Count {
  readonly sum: number;
  readonly total: number;
  readonly yakuman: boolean;
  /** Whether it can be won without Riichi: asked of open hands only. */
  readonly yaku: boolean;
}

/** Every way to count the hand: each split, with each group the winning tile can complete. */
function countByHand(hand: FuHand): Count[] {
  const winning: string = hand.winning.kind;
  const held: string[] = [...hand.concealed.map(({ kind }) => kind), winning];
  const kans: string[] = hand.kans.map((kan) => kan[0]!.kind);
  const called = hand.calls.map((call) => tilesOfCall(call).map(({ kind }): string => kind).sort());
  const isOpen = called.length > 0;
  const all = [...held, ...kans.flatMap((kan) => [kan, kan, kan, kan]), ...called.flat()];
  const ron = hand.won === 'ron';
  const kinds = [...new Set(held)];
  const ways: Count[] = [];

  const tilesYakuman =
    all.every((tile) => tile.endsWith('z')) ||
    all.every((tile) => /^[19][mps]$/.test(tile)) ||
    all.every((tile) => ['2s', '3s', '4s', '6s', '8s', '6z'].includes(tile)) ||
    ['m', 'p', 's'].some((suit) => take(held, [...'1112345678999'].map((rank) => rank + suit))?.[0]?.endsWith(suit));
  if (kinds.length === 7 && held.length === 14 && kinds.every((kind) => take(held, [kind, kind]))) {
    ways.push({ sum: 25, total: 25, yakuman: tilesYakuman, yaku: false });
  }

  const heldCounts = new Map<string, number>();
  for (const tile of held) heldCounts.set(tile, (heldCounts.get(tile) ?? 0) + 1);
  const groups = [
    ...kinds.filter((kind) => heldCounts.get(kind)! >= 3).map((kind) => [kind, kind, kind]),
    ...RUNS.filter((run) => run.every((tile) => heldCounts.has(tile))),
  ];
  for (const pair of kinds) {
    const rest = take(held, [pair, pair]);
    if (!rest) continue;
    for (const melds of split(rest, groups)) {
      for (const completed of [...melds.keys(), 'pair' as const]) {
        const group = completed === 'pair' ? [pair, pair] : melds[completed]!;
        if (!group.includes(winning)) continue;
        const run = group[0] !== group[1];
        const others = group.filter((tile) => tile !== winning).map((tile) => Number(tile[0]));
        const twoSided = run && others[1]! - others[0]! === 1 && others[0] !== 1 && others[1] !== 9;
        const pairFu =
          (/[567]z/.test(pair) ? 2 : 0) +
          (pair === '1z' ? 2 : 0) +
          (pair === SEAT_TILES[hand.seat] ? 2 : 0);
        const waitFu = completed === 'pair' || (run && !twoSided) ? 2 : 0;
        const calledTriplets = called.filter(([a, b]) => a === b);
        const triplets = melds.flatMap(([a, b], index) =>
          a === b ? [{ tile: a!, open: ron && index === completed }] : [],
        );
        const named = [
          ...triplets.map(({ tile }) => tile),
          ...kans,
          ...calledTriplets.map(([tile]) => tile!),
        ];
        const winds = named.filter((tile) => /[1234]z/.test(tile)).length;
        const yakuman =
          tilesYakuman ||
          kans.length + triplets.filter(({ open }) => !open).length === 4 ||
          kans.length + calledTriplets.filter((group) => group.length === 4).length === 4 ||
          named.filter((tile) => /[567]z/.test(tile)).length === 3 ||
          winds === 4 ||
          (winds === 3 && /[1234]z/.test(pair));
        const yaku = isOpen && hasOpenYaku([...melds, ...called, ...kans.map((k) => [k, k, k, k])], pair, {
          all,
          seat: SEAT_TILES[hand.seat],
          concealedTriplets: kans.length + triplets.filter(({ open }) => !open).length,
        });
        if (!isOpen && named.length === 0 && pairFu === 0 && twoSided) {
          ways.push({ sum: ron ? 30 : 20, total: ron ? 30 : 20, yakuman, yaku });
          continue;
        }
        const base =
          (ron ? (isOpen ? 20 : 30) : 22) +
          calledTriplets.reduce(
            (fu, group) => fu + (group.length === 4 ? 8 : 2) * (outside(group[0]!) ? 2 : 1),
            0,
          ) +
          triplets.reduce((fu, { tile, open }) => fu + (open ? 2 : 4) * (outside(tile) ? 2 : 1), 0) +
          kans.reduce((fu, tile) => fu + (outside(tile) ? 32 : 16), 0) +
          pairFu +
          waitFu;
        // An open Ron is never under 30.
        const sum = base === 20 && ron ? 30 : base;
        ways.push({ sum, total: Math.ceil(sum / 10) * 10, yakuman, yaku });
      }
    }
  }
  return ways;
}

/** The yaku an open hand can have, leaving out those won by luck. */
function hasOpenYaku(
  groups: readonly (readonly string[])[],
  pair: string,
  hand: { all: readonly string[]; seat: string; concealedTriplets: number },
): boolean {
  const runs = groups.filter(([a, b]) => a !== b).map((group) => [...group].sort()[0]!);
  const triplets = groups.filter(([a, b]) => a === b).map(([a]) => a!);
  const suits = new Set(hand.all.filter((tile) => !tile.endsWith('z')).map((tile) => tile[1]));
  const dragons = (tile: string) => /[567]z/.test(tile);
  const inEverySuit = (tiles: readonly string[]) =>
    tiles.some((tile) => ['m', 'p', 's'].every((suit) => tiles.includes(`${tile[0]}${suit}`)));
  return (
    triplets.some((tile) => dragons(tile) || tile === hand.seat || tile === '1z') ||
    hand.all.every((tile) => !outside(tile)) ||
    // Chanta, Junchan and Honroutou.
    [...groups, [pair]].every((group) => group.some(outside)) ||
    inEverySuit(runs) ||
    inEverySuit(triplets.filter((tile) => !tile.endsWith('z'))) ||
    ['m', 'p', 's'].some((suit) => [1, 4, 7].every((rank) => runs.includes(`${rank}${suit}`))) ||
    runs.length === 0 ||
    // Half and Full Flush.
    suits.size === 1 ||
    hand.concealedTriplets >= 3 ||
    (dragons(pair) && triplets.filter(dragons).length === 2) ||
    groups.filter((group) => group.length === 4).length >= 3
  );
}

const ROUNDS = 100;

describe('dealt rounds', () => {
  let rounds: { hand: FuHand; counted: FuHandCount }[][] = [];
  let dealt: { hand: FuHand; counted: FuHandCount }[] = [];

  beforeAll(() => {
    const random = createRandom(59);
    rounds = Array.from({ length: ROUNDS }, () =>
      dealFuHands(random).map((hand) => ({ hand, counted: countFuHand(hand)! })),
    );
    dealt = rounds.flat();
  });

  test('every hand is legal, no yakuman, and has one right answer', () => {
    for (const { hand, counted } of dealt) {
      const tiles = [...hand.concealed, hand.winning, ...hand.kans.flat(), ...hand.calls.flatMap(tilesOfCall)];
      const kinds = tiles.map(({ kind }) => kind);
      const fourths = hand.calls.filter(({ type }) => type === 'kan' || type === 'added-kan');
      if (kinds.length !== 14 + hand.kans.length + fourths.length) {
        expect(kinds).toHaveLength(14 + hand.kans.length + fourths.length);
      }
      const ids = tiles.map(({ id }) => id);
      if (new Set(ids).size !== tiles.length) expect(new Set(ids).size).toBe(tiles.length);
      // Every tile of the groups shown after a miss is a tile of the hand, once.
      const groupIds = counted.groups.flat().map(({ id }) => id).sort((a, b) => a - b);
      const sortedIds = [...ids].sort((a, b) => a - b);
      if (groupIds.length !== sortedIds.length || groupIds.some((id, i) => id !== sortedIds[i])) {
        expect(groupIds).toEqual(sortedIds);
      }
      const kindCounts = new Map<string, number>();
      for (const kind of kinds) {
        const count = (kindCounts.get(kind) ?? 0) + 1;
        if (count > 4) expect(count).toBeLessThan(5);
        kindCounts.set(kind, count);
      }

      const ways = countByHand(hand);
      if (ways.length === 0) expect(ways.length).toBeGreaterThan(0);
      if (ways.some(({ yakuman }) => yakuman)) expect(ways.some(({ yakuman }) => yakuman)).toBe(false);
      const sums = [...new Set(ways.map(({ sum }) => sum))];
      if (sums.length !== 1 || sums[0] !== counted.sum) expect(sums).toEqual([counted.sum]);
      const totals = [...new Set(ways.map(({ total }) => total))];
      if (totals.length !== 1 || totals[0] !== counted.total) expect(totals).toEqual([counted.total]);
      if (hand.calls.length > 0) {
        if (!ways.some(({ yaku }) => yaku)) expect(ways.some(({ yaku }) => yaku)).toBe(true);
        if (counted.score.yaku.length === 0) expect(counted.score.yaku.length).toBeGreaterThan(0);
        if (counted.score.yaku.some(({ id }) => id === 'riichi')) {
          expect(counted.score.yaku.map(({ id }) => id)).not.toContain('riichi');
        }
        if (counted.score.dora !== 0) expect(counted.score.dora).toBe(0);
      }
    }
    expect(dealt).toHaveLength(ROUNDS * 10);
  });

  test('four hands of a round are open, mixed among the closed', () => {
    const openAt = Array<number>(10).fill(0);
    for (const round of rounds) {
      const open = round.map(({ hand }) => (hand.calls.length > 0 ? 'o' : 'c')).join('');
      expect(open.replaceAll('c', '')).toHaveLength(4);
      expect(open).not.toContain('ooo');
      [...open].forEach((each, at) => (openAt[at]! += each === 'o' ? 1 : 0));
    }
    for (const times of openAt) expect(times / ROUNDS).toBeGreaterThan(0.3);
  });

  test('called groups are as they could be at a table, and few enough to lie in a row', () => {
    const seen = new Set<string>();
    for (const { hand } of dealt) {
      for (const call of hand.calls) {
        seen.add(`${call.type} from ${call.from}`);
        const ranks = tilesOfCall(call).map(({ kind }) => Number(kind[0]));
        if (call.type === 'chii') seen.add(`chii taken ${ranks[0]! - Math.min(...ranks)}`);
      }
      const apart = hand.kans.length + hand.calls.length;
      if (hand.calls.length > 0) expect(apart).toBeLessThanOrEqual(3);
      if (hand.calls.length > 0 && apart === 3) {
        expect(hand.kans).toHaveLength(0);
        expect(hand.calls.map(({ type }) => type)).not.toContain('kan');
      }
    }
    // A Chii only from the left, each of its three tiles taken at times; the rest from anyone.
    expect([...seen].sort()).toEqual(
      [
        'chii from left',
        ...['chii taken 0', 'chii taken 1', 'chii taken 2'],
        ...['pon', 'kan', 'added-kan'].flatMap((type) =>
          ['left', 'across', 'right'].map((from) => `${type} from ${from}`),
        ),
      ].sort(),
    );
  });

  test('a round is ten hands with a real mix of totals', () => {
    for (const round of rounds) {
      const totals = round.map(({ counted }) => counted.total);
      expect(totals).toHaveLength(10);
      // So always answering 30, always 40, or either, gets no more than half right.
      expect(totals.filter((total) => total === 30 || total === 40).length).toBeLessThanOrEqual(5);
      expect(totals.filter((total) => total >= 50).length).toBeGreaterThanOrEqual(3);
      const reasons = round.map(({ counted }) => counted.lines[0]!.reason);
      expect(reasons).toEqual(expect.arrayContaining(['Seven Pairs', 'Pinfu tsumo', 'Pinfu ron']));
    }
  });

  test('every rule turns up often', () => {
    const share = (has: (each: (typeof dealt)[number]) => boolean) => dealt.filter(has).length / dealt.length;
    const line = (reason: RegExp) => share(({ counted }) => counted.lines.some((each) => reason.test(each.reason)));
    for (const reason of [
      /^Triplet/,
      /^Concealed triplet/,
      /^Closed Kan/,
      /^Open triplet/,
      /^Open Kan/,
      /^30-fu floor$/,
      /^(Dragon|Seat|Prevalent).* pair$/,
      /^Gap wait/,
      /^Edge wait/,
      /^Pair wait/,
      /^Two-sided wait/,
      /^Two-pair wait/,
    ]) {
      expect(line(reason), String(reason)).toBeGreaterThan(0.03);
    }
    for (const won of ['self-draw', 'ron']) expect(share(({ hand }) => hand.won === won)).toBeGreaterThan(0.35);
    // A Kan does not always mean 50 or more.
    expect(share(({ hand, counted }) => hand.kans.length > 0 && counted.total === 40)).toBeGreaterThan(0.01);
  });

  test('the lines add up to the answer, follow WWPT order, and say why each is worth what it is', () => {
    for (const { counted } of dealt) {
      const sum = counted.lines.reduce((acc, { fu }) => acc + fu, 0);
      if (sum !== counted.sum) expect(sum).toBe(counted.sum);
      if (counted.lines.length > 1) {
        // Base -> Win -> Wait -> Pair -> Triplets & Kans (and Sequences) -> optional 30-fu floor.
        expect(counted.lines[0]!.reason).toBe('Base');
        expect(counted.lines[1]!.reason).toMatch(/^(Tsumo|Closed ron|Open ron)$/);
        expect(counted.lines[2]!.reason).toMatch(/wait$/);
        expect(counted.lines[3]!.reason).toMatch(/pair$/i);
      }
      for (const { fu, reason, details } of counted.lines) {
        const working = details.find((detail) => detail.includes('×'));
        if (working) {
          const product = working.split(' × ').reduce((all, part) => all * parseInt(part), 1);
          if (product !== fu) expect(product).toBe(fu);
        }
        if (/wait$/.test(reason) && details.length !== 1) expect(details).toHaveLength(1);
      }
    }
    expect(dealt).toHaveLength(ROUNDS * 10);
  });
});

test('a round follows from its seed', () => {
  expect(dealFuHands(createRandom(7))).toEqual(dealFuHands(createRandom(7)));
  expect(dealFuHands(createRandom(7))).not.toEqual(dealFuHands(createRandom(8)));
});

const count = (
  concealed: string,
  winning: TileKind,
  won: FuHand['won'],
  seat: Wind,
  kans: TileKind[] = [],
  calls: FuCallKinds[] = [],
) => countFuHand(layFuHand(parseTiles(concealed), winning, kans, won, seat, calls));

const pon = (tile: TileKind): FuCallKinds => ({ type: 'pon', tile, from: 'across' });
const chii = (tile: TileKind): FuCallKinds => ({ type: 'chii', tile, from: 'left' });

const lines = (counted: ReturnType<typeof count>) => counted!.lines.map(({ fu, reason }) => `${fu} ${reason}`);

test('a triplet completed by ron in an open hand follows Base -> Win -> Wait -> Pair -> Triplets order', () => {
  const counted = count('234m99s55p', '9s', 'ron', 'south', [], [pon('5z'), chii('6p')]);
  expect(counted!.lines).toEqual([
    { fu: 20, reason: 'Base', details: [] },
    { fu: 0, reason: 'Open ron', details: ['Only a closed ron adds 10'] },
    { fu: 0, reason: 'Two-pair wait', details: ['Two tile kinds complete either pair'] },
    { fu: 0, reason: 'Pair', details: ['Number pairs add 0 fu'] },
    { fu: 4, reason: 'Open triplet of White dragons', details: ['2 × 2 honour'] },
    { fu: 4, reason: 'Triplet of 9s', details: ['Completed from a discard, so not concealed', '2 × 2 terminal'] },
    { fu: 0, reason: 'Sequences', details: [] },
  ]);
  expect(counted).toMatchObject({ sum: 28, total: 30 });
});

test('an open Kan and an added Kan count alike', () => {
  const open: FuCallKinds = { type: 'kan', tile: '1m', from: 'across' };
  const kan = count('456p78s11z', '9s', 'self-draw', 'south', [], [open, pon('7z')]);
  expect(lines(kan)).toEqual([
    '20 Base',
    '2 Tsumo',
    '0 Two-sided wait',
    '2 Prevalent wind pair',
    '16 Open Kan of 1s',
    '4 Open triplet of Red dragons',
    '0 Sequences',
  ]);
  expect(kan).toMatchObject({ sum: 44, total: 50 });

  const added: FuCallKinds = { type: 'added-kan', tile: '5p', from: 'right' };
  const counted = count('234m22s67p', '8p', 'self-draw', 'south', [], [added, chii('3s')]);
  expect(lines(counted)).toContain('8 Open Kan of 5s');
  expect(counted).toMatchObject({ sum: 30, total: 30 });
  expect(counted!.groups[0]!.map(({ kind }) => kind)).toEqual(['5p', '5p', '5p', '5p']);
});

test('an open hand with nothing to add counts as 30 by ron and explains the 30-fu floor', () => {
  const counted = count('567p345s88m67s', '8s', 'ron', 'south', [], [chii('2m')]);
  expect(counted!.lines).toEqual([
    { fu: 20, reason: 'Base', details: [] },
    { fu: 0, reason: 'Open ron', details: ['Only a closed ron adds 10'] },
    { fu: 0, reason: 'Two-sided wait', details: ['Two tile kinds complete 6-7 (5 or 8)'] },
    { fu: 0, reason: 'Pair', details: ['Number pairs add 0 fu'] },
    { fu: 0, reason: 'Sequences', details: [] },
    {
      fu: 10,
      reason: '30-fu floor',
      details: ['Only Pinfu tsumo can be 20; every other standard hand is at least 30'],
    },
  ]);
  expect(counted).toMatchObject({ sum: 30, total: 30 });
});

test('Pinfu tsumo, Pinfu ron, and Seven Pairs explain their rules cleanly', () => {
  expect(count('234567m34p789s22p', '5p', 'self-draw', 'south')!.lines).toEqual([
    {
      fu: 20,
      reason: 'Pinfu tsumo',
      details: [
        'Four sequences, a worthless pair, and a two-sided wait',
        'The +2 tsumo bonus is waived so Pinfu stays no-fu',
      ],
    },
  ]);
  expect(count('234567m34p789s22p', '5p', 'ron', 'south')!.lines).toEqual([
    {
      fu: 30,
      reason: 'Pinfu ron',
      details: [
        'Four sequences, a worthless pair, and a two-sided wait',
        '20 base + 10 closed ron = 30',
      ],
    },
  ]);
  expect(count('2277s115588p44m6z', '6z', 'self-draw', 'south')!.lines).toEqual([
    { fu: 25, reason: 'Seven Pairs', details: ['Fixed, not rounded'] },
  ]);
});

test('a pair of both winds in an open hand', () => {
  const counted = count('234m567p78s11z', '9s', 'ron', 'east', [], [pon('7z')]);
  expect(lines(counted)).toContain('4 Seat and prevalent wind pair');
  expect(counted).toMatchObject({ sum: 28, total: 30 });
});

test('no count for an open hand without a yaku, though the same hand closed has Riichi', () => {
  expect(count('567p345s88m67s', '8s', 'ron', 'south', [], [chii('1m')])).toBeNull();
  expect(count('123m567p345s88m67s', '8s', 'ron', 'south')).not.toBeNull();
  expect(count('567p345s88m67s', '8s', 'self-draw', 'south', [], [chii('1m')])).toBeNull();
});

test('the example of the guide, line by line in WWPT order', () => {
  expect(count('111678m46p234s77z', '5p', 'self-draw', 'south')).toMatchObject({
    lines: [
      { fu: 20, reason: 'Base', details: [] },
      { fu: 2, reason: 'Tsumo', details: [] },
      { fu: 2, reason: 'Gap wait', details: ['Only one tile kind completes 4-6 (5)'] },
      { fu: 2, reason: 'Dragon pair', details: ['Dragons are always valued'] },
      { fu: 8, reason: 'Concealed triplet of 1s', details: ['2 × 2 concealed × 2 terminal'] },
      { fu: 0, reason: 'Sequences', details: [] },
    ],
    sum: 34,
    total: 40,
  });
});

test('a triplet completed by ron is not concealed, though the same tile drawn is', () => {
  const line = (won: FuHand['won']) =>
    count('234678m234s99p44z', '4z', won, 'south')!.lines.find(({ reason }) => /triplet/i.test(reason));
  expect(line('ron')).toEqual({
    fu: 4,
    reason: 'Triplet of North winds',
    details: ['Completed from a discard, so not concealed', '2 × 2 honour'],
  });
  expect(line('self-draw')).toMatchObject({ fu: 8, details: ['2 × 2 concealed × 2 honour'] });
});

test('parts that add nothing are listed too, with clear explanations', () => {
  const { lines } = count('234678m234s99p44z', '4z', 'ron', 'south')!;
  expect(lines.filter(({ fu }) => fu === 0)).toEqual([
    { fu: 0, reason: 'Two-pair wait', details: ['Two tile kinds complete either pair'] },
    { fu: 0, reason: 'Pair', details: ['Number pairs add 0 fu, even 1s and 9s'] },
    { fu: 0, reason: 'Sequences', details: [] },
  ]);
});

test.each<[string, ReturnType<typeof count>]>([
  ['three triplets that are also three sequences', count('11122233m456p99s', '3m', 'self-draw', 'south')],
  ['Pinfu that is also a closed wait', count('2344m567p234678s', '4m', 'ron', 'south')],
  ['two double sequences that are also Seven Pairs', count('112233m445566p9s', '9s', 'ron', 'south')],
  ['a yakuman', count('111333m555p777s9s', '9s', 'ron', 'south')],
  // Chinitsu 6, Junchan 3, Ryanpeiko 3, Riichi 1, Menzen Tsumo 1.
  ['a counted yakuman', count('1122337789999m', '8m', 'self-draw', 'south')],
  ['a hand that is not complete', count('111333m555p778s9s', '9s', 'ron', 'south')],
])('no count for %s', (_, counted) => {
  expect(counted).toBeNull();
});
