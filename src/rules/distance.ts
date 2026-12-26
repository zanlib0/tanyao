/**
 * How far a hand is from ready: the fewest tiles missing from any complete hand
 * with no more than four of a kind, minus one. 0 is ready, -1 complete.
 *
 * For melds and a pair each suit, and the honours, is solved on its own by
 * dynamic programming, and the four are then put together.
 */
import type { HandKinds } from './analysis';
import type { LevelConfig } from './levels';
import { ALL_KINDS, COPIES_PER_KIND, isTerminalOrHonour, kindIndex, type TileKind } from './tiles';

/** Where each group of kinds starts in `ALL_KINDS`, and whether it makes sequences. */
const GROUPS = [
  { at: 0, size: 9, runs: true },
  { at: 9, size: 9, runs: true },
  { at: 18, size: 9, runs: true },
  { at: 27, size: 7, runs: false },
];
const ORPHANS = ALL_KINDS.filter(isTerminalOrHonour).map(kindIndex);
const MOST_MELDS = 4;
const PAIRS_IN_SEVEN_PAIRS = 7;

/**
 * The fewest missing tiles for a number of melds, without and with the pair,
 * at `melds * 2 + pair`.
 */
type Table = number[];

const emptyTable = (): Table => Array<number>((MOST_MELDS + 1) * 2).fill(Infinity);

const solved = new Map<string, Table>();

/** `held` and `room` are the tiles held, and the most there can be, of each kind in one group. */
function solveGroup(held: readonly number[], room: readonly number[], runs: boolean): Table {
  const key = `${held.join('')} ${room.join('')} ${runs}`;
  const known = solved.get(key);
  if (known) return known;

  // By the sequences begun one and two ranks back, which still want this rank.
  let states = new Map<string, { before: number; last: number; table: Table }>();
  const first = emptyTable();
  first[0] = 0;
  states.set('0 0', { before: 0, last: 0, table: first });

  held.forEach((own, rank) => {
    const next: typeof states = new Map();
    for (const { before, last, table } of states.values()) {
      const starts = runs && rank <= held.length - 3 ? COPIES_PER_KIND : 0;
      for (let begun = 0; begun <= starts; begun++) {
        for (let triplet = 0; triplet <= 1; triplet++) {
          for (let pair = 0; pair <= 1; pair++) {
            const wanted = before + last + begun + triplet * 3 + pair * 2;
            if (wanted > room[rank]!) continue;
            const cost = Math.max(0, wanted - own);
            const key = `${last} ${begun}`;
            let state = next.get(key);
            if (!state) next.set(key, (state = { before: last, last: begun, table: emptyTable() }));
            for (let melds = 0; melds + begun + triplet <= MOST_MELDS; melds++) {
              for (let pairs = 0; pairs + pair <= 1; pairs++) {
                const to = (melds + begun + triplet) * 2 + pairs + pair;
                state.table[to] = Math.min(state.table[to]!, table[melds * 2 + pairs]! + cost);
              }
            }
          }
        }
      }
    }
    states = next;
  });

  const result = states.get('0 0')!.table;
  solved.set(key, result);
  return result;
}

function combine(a: Table, b: Table): Table {
  const result = emptyTable();
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      const melds = (i >> 1) + (j >> 1);
      const pairs = (i & 1) + (j & 1);
      if (melds > MOST_MELDS || pairs > 1) continue;
      const to = melds * 2 + pairs;
      result[to] = Math.min(result[to]!, a[i]! + b[j]!);
    }
  }
  return result;
}

/** Missing tiles for Seven Pairs: seven different kinds, two of each. */
function sevenPairsMissing(counts: readonly number[]): number {
  const best = counts.map((n) => Math.min(n, 2)).sort((a, b) => b - a);
  return best.slice(0, PAIRS_IN_SEVEN_PAIRS).reduce((missing, n) => missing - n, 14);
}

/** Missing tiles for Thirteen Orphans: each of the thirteen, and one of them twice. */
function orphansMissing(counts: readonly number[]): number {
  const kinds = ORPHANS.filter((i) => counts[i]! > 0).length;
  const paired = ORPHANS.some((i) => counts[i]! >= 2);
  return 14 - kinds - (paired ? 1 : 0);
}

/** How far the hand is from ready in each shape: `Infinity` for one it cannot take. */
export interface ShapeDistances {
  readonly standard: number;
  readonly sevenPairs: number;
  readonly thirteenOrphans: number;
}

export function shapeDistances(hand: HandKinds, level: LevelConfig): ShapeDistances {
  const kans = hand.kans ?? [];
  const counts = ALL_KINDS.map(() => 0);
  for (const kind of hand.concealed) counts[kindIndex(kind)]!++;
  // A kind in a Kan is used up, and one not in the level was never there.
  const room = ALL_KINDS.map(() => 0);
  for (const kind of level.kinds) if (!kans.includes(kind)) room[kindIndex(kind)] = COPIES_PER_KIND;

  const table = GROUPS.map(({ at, size, runs }) =>
    solveGroup(counts.slice(at, at + size), room.slice(at, at + size), runs),
  ).reduce(combine);
  const closed = kans.length === 0;
  return {
    standard: table[(level.melds - kans.length) * 2 + 1]! - 1,
    sevenPairs: closed && level.sevenPairs ? sevenPairsMissing(counts) - 1 : Infinity,
    thirteenOrphans: closed && level.thirteenOrphans ? orphansMissing(counts) - 1 : Infinity,
  };
}

export function distanceToReady(hand: HandKinds, level: LevelConfig): number {
  return Math.min(...Object.values(shapeDistances(hand, level)));
}

/**
 * The kinds that would bring the hand closer, or complete a ready one, in hand
 * order. Says nothing of how many are left to draw.
 */
export function usefulKinds(hand: HandKinds, level: LevelConfig): TileKind[] {
  const now = distanceToReady(hand, level);
  return level.kinds.filter(
    (kind) =>
      !hand.kans?.includes(kind) &&
      hand.concealed.filter((held) => held === kind).length < COPIES_PER_KIND &&
      distanceToReady({ concealed: [...hand.concealed, kind], kans: hand.kans }, level) < now,
  );
}
