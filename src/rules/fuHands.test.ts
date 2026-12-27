/** Hands are counted here a second time, from the guide in issue #58, without the code under test. */
import { expect, test } from 'vitest';
import { countFuHand, dealFuHands, layFuHand, type FuHand } from './fuHands';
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
}

/** Every way to count the hand: each split, with each group the winning tile can complete. */
function countByHand(hand: FuHand): Count[] {
  const winning: string = hand.winning.kind;
  const held: string[] = [...hand.concealed.map(({ kind }) => kind), winning];
  const kans: string[] = hand.kans.map((kan) => kan[0]!.kind);
  const all = [...held, ...kans.flatMap((kan) => [kan, kan, kan, kan])];
  const ron = hand.won === 'ron';
  const kinds = [...new Set(held)];
  const ways: Count[] = [];

  const tilesYakuman =
    all.every((tile) => tile.endsWith('z')) ||
    all.every((tile) => /^[19][mps]$/.test(tile)) ||
    all.every((tile) => ['2s', '3s', '4s', '6s', '8s', '6z'].includes(tile)) ||
    ['m', 'p', 's'].some((suit) => take(held, [...'1112345678999'].map((rank) => rank + suit))?.[0]?.endsWith(suit));
  if (kinds.length === 7 && held.length === 14 && kinds.every((kind) => take(held, [kind, kind]))) {
    ways.push({ sum: 25, total: 25, yakuman: tilesYakuman });
  }

  const groups = [...kinds.map((kind) => [kind, kind, kind]), ...RUNS];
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
        const triplets = melds.flatMap(([a, b], index) =>
          a === b ? [{ tile: a!, open: ron && index === completed }] : [],
        );
        const named = [...triplets.map(({ tile }) => tile), ...kans];
        const winds = named.filter((tile) => /[1234]z/.test(tile)).length;
        const yakuman =
          tilesYakuman ||
          kans.length + triplets.filter(({ open }) => !open).length === 4 ||
          named.filter((tile) => /[567]z/.test(tile)).length === 3 ||
          winds === 4 ||
          (winds === 3 && /[1234]z/.test(pair));
        if (named.length === 0 && pairFu === 0 && twoSided) {
          ways.push({ sum: ron ? 30 : 20, total: ron ? 30 : 20, yakuman });
          continue;
        }
        const sum =
          (ron ? 30 : 22) +
          triplets.reduce((fu, { tile, open }) => fu + (open ? 2 : 4) * (outside(tile) ? 2 : 1), 0) +
          kans.reduce((fu, tile) => fu + (outside(tile) ? 32 : 16), 0) +
          pairFu +
          waitFu;
        ways.push({ sum, total: Math.ceil(sum / 10) * 10, yakuman });
      }
    }
  }
  return ways;
}

const ROUNDS = 400;
const random = createRandom(59);
const rounds = Array.from({ length: ROUNDS }, () =>
  dealFuHands(random).map((hand) => ({ hand, counted: countFuHand(hand)! })),
);
const dealt = rounds.flat();

test('every hand is legal, no yakuman, and has one right answer', () => {
  for (const { hand, counted } of dealt) {
    const kinds = [...hand.concealed, hand.winning, ...hand.kans.flat()].map(({ kind }) => kind);
    expect(kinds).toHaveLength(14 + hand.kans.length);
    for (const kind of kinds) expect(kinds.filter((other) => other === kind).length).toBeLessThan(5);

    const ways = countByHand(hand);
    expect(ways.length).toBeGreaterThan(0);
    expect(ways.some(({ yakuman }) => yakuman)).toBe(false);
    expect([...new Set(ways.map(({ sum }) => sum))]).toEqual([counted.sum]);
    expect([...new Set(ways.map(({ total }) => total))]).toEqual([counted.total]);
  }
});

test('a round is ten hands with a real mix of totals', () => {
  for (const round of rounds) {
    const totals = round.map(({ counted }) => counted.total);
    expect(totals).toHaveLength(10);
    expect(totals.filter((total) => total === 30 || total === 40).length).toBeLessThanOrEqual(5);
    expect(totals.filter((total) => total >= 50).length).toBeGreaterThanOrEqual(3);
    const reasons = round.map(({ counted }) => counted.lines[0]!.reason);
    expect(reasons).toEqual(expect.arrayContaining(['Seven Pairs', 'Pinfu self-draw', 'Pinfu by Ron']));
  }
});

test('every rule turns up often', () => {
  const share = (has: (each: (typeof dealt)[number]) => boolean) => dealt.filter(has).length / dealt.length;
  const line = (reason: RegExp) => share(({ counted }) => counted.lines.some((each) => reason.test(each.reason)));
  for (const reason of [
    /^Triplet/,
    /^Concealed triplet/,
    /^Closed Kan/,
    /^(Dragon|Seat|Round).* pair$/,
    /^Closed wait/,
    /^Edge wait/,
    /^Single wait/,
    /^Two-sided wait/,
    /^Wait on two pairs/,
  ]) {
    expect(line(reason), String(reason)).toBeGreaterThan(0.03);
  }
  for (const won of ['self-draw', 'ron']) expect(share(({ hand }) => hand.won === won)).toBeGreaterThan(0.35);
  // A Kan does not always mean 50 or more.
  expect(share(({ hand, counted }) => hand.kans.length > 0 && counted.total === 40)).toBeGreaterThan(0.01);
});

test('the lines add up to the answer, and say why each is worth what it is', () => {
  for (const { counted } of dealt) {
    expect(counted.lines.reduce((sum, { fu }) => sum + fu, 0)).toBe(counted.sum);
    for (const { fu, reason, details } of counted.lines) {
      const working = details.find((detail) => detail.includes('×'));
      if (working) expect(working.split(' × ').reduce((all, part) => all * parseInt(part), 1)).toBe(fu);
      if (/wait$/.test(reason) && fu > 0) expect(details).toHaveLength(1);
    }
  }
});

test('a round follows from its seed', () => {
  expect(dealFuHands(createRandom(7))).toEqual(dealFuHands(createRandom(7)));
  expect(dealFuHands(createRandom(7))).not.toEqual(dealFuHands(createRandom(8)));
});

const count = (concealed: string, winning: TileKind, won: FuHand['won'], seat: Wind, kans: TileKind[] = []) =>
  countFuHand(layFuHand(parseTiles(concealed), winning, kans, won, seat));

test('the example of the guide, line by line', () => {
  expect(count('111678m46p234s77z', '5p', 'self-draw', 'south')).toMatchObject({
    lines: [
      { fu: 20, reason: 'Base' },
      { fu: 2, reason: 'Self-draw' },
      { fu: 8, reason: 'Concealed triplet of 1s', details: ['2 × 2 concealed × 2 for 1'] },
      { fu: 0, reason: 'Sequences' },
      { fu: 2, reason: 'Dragon pair' },
      { fu: 2, reason: 'Closed wait', details: ['The winning tile is in the middle'] },
    ],
    sum: 34,
    total: 40,
  });
});

test('a triplet completed by Ron is not concealed, though the same tile drawn is', () => {
  const line = (won: FuHand['won']) =>
    count('234678m234s99p44z', '4z', won, 'south')!.lines.find(({ reason }) => /triplet/i.test(reason));
  expect(line('ron')).toEqual({
    fu: 4,
    reason: 'Triplet of North winds',
    details: ['Completed by Ron, so not concealed', '2 × 2 honour'],
  });
  expect(line('self-draw')).toMatchObject({ fu: 8, details: ['2 × 2 concealed × 2 honour'] });
});

test('parts that add nothing are listed too', () => {
  const { lines } = count('234678m234s99p44z', '4z', 'ron', 'south')!;
  expect(lines.filter(({ fu }) => fu === 0)).toEqual([
    { fu: 0, reason: 'Sequences', details: [] },
    { fu: 0, reason: 'Pair', details: ['Not a dragon, seat wind or round wind'] },
    { fu: 0, reason: 'Wait on two pairs', details: [] },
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
