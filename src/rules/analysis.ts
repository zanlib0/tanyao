/**
 * Hand analysis: every way to read a complete hand, what a hand is waiting for,
 * and why a hand is not complete. Works on tile kinds, not physical tiles.
 */
import type { LevelConfig } from './levels';
import { tileName } from './names';
import {
  ALL_KINDS,
  COPIES_PER_KIND,
  isHonour,
  isTerminalOrHonour,
  kindIndex,
  rankOf,
  type TileKind,
} from './tiles';

export interface HandKinds {
  /** Tiles not in a kan or a called group. A complete hand includes the winning tile here. */
  readonly concealed: readonly TileKind[];
  /** Closed kans, one entry each, named by their tile. */
  readonly kans?: readonly TileKind[];
  /** Groups made with another player's discard, which open the hand. */
  readonly calls?: readonly Call[];
}

/**
 * A called group, named by its tile: of a chii, the lowest one. A `kan` is an
 * open Kan, and an `added-kan` a pon with the fourth tile added to it.
 */
export interface Call {
  readonly type: 'chii' | 'pon' | 'kan' | 'added-kan';
  readonly tile: TileKind;
}

export type MeldType = 'sequence' | 'triplet' | 'kan';

export interface Meld {
  readonly type: MeldType;
  /** Three tiles, or four for a kan, in hand order. */
  readonly tiles: readonly TileKind[];
  /** Made with another player's discard, or added to such a group. */
  readonly open?: true;
}

export interface StandardReading {
  readonly shape: 'standard';
  /** Closed kans first, then the called groups, then the concealed melds. */
  readonly melds: readonly Meld[];
  readonly pair: TileKind;
}

export interface SevenPairsReading {
  readonly shape: 'seven-pairs';
  /** Seven different kinds in hand order. */
  readonly pairs: readonly TileKind[];
}

export interface ThirteenOrphansReading {
  readonly shape: 'thirteen-orphans';
  /** The kind held twice. */
  readonly pair: TileKind;
}

export type Reading = StandardReading | SevenPairsReading | ThirteenOrphansReading;

/** A reading together with the group the winning tile completes. */
export type WinReading =
  | (StandardReading & {
      /** An index into `melds` (never a kan or a called group), or the pair. */
      readonly completes: number | 'pair';
    })
  | SevenPairsReading
  | ThirteenOrphansReading;

/** How many of each kind, indexed like `ALL_KINDS`. */
type Counts = number[];

const ORPHAN_KINDS = ALL_KINDS.filter(isTerminalOrHonour);

function count(kinds: readonly TileKind[]): Counts {
  const counts = ALL_KINDS.map(() => 0);
  for (const kind of kinds) counts[kindIndex(kind)]!++;
  return counts;
}

function startsSequence(counts: Counts, i: number): boolean {
  const kind = ALL_KINDS[i]!;
  return !isHonour(kind) && rankOf(kind) <= 7 && counts[i + 1]! > 0 && counts[i + 2]! > 0;
}

/** Changes the counts, runs `then`, and puts them back. */
function without<T>(counts: Counts, indices: readonly number[], then: () => T): T {
  for (const i of indices) counts[i]!--;
  const result = then();
  for (const i of indices) counts[i]!++;
  return result;
}

/** Every way to split all the counted tiles into melds. May repeat a split in another order. */
function splitIntoMelds(counts: Counts): Meld[][] {
  const i = counts.findIndex((n) => n > 0);
  if (i < 0) return [[]];

  const options: [MeldType, number[]][] = [];
  if (counts[i]! >= 3) options.push(['triplet', [i, i, i]]);
  if (startsSequence(counts, i)) options.push(['sequence', [i, i + 1, i + 2]]);

  return options.flatMap(([type, indices]) => {
    const meld: Meld = { type, tiles: indices.map((index) => ALL_KINDS[index]!) };
    return without(counts, indices, () => splitIntoMelds(counts)).map((rest) => [meld, ...rest]);
  });
}

const meldKey = (meld: Meld) => `${meld.type}:${meld.tiles[0]}`;

function calledMeld({ type, tile }: Call): Meld {
  if (type === 'chii') {
    const at = kindIndex(tile);
    return { type: 'sequence', tiles: ALL_KINDS.slice(at, at + 3), open: true };
  }
  const size = type === 'pon' ? 3 : 4;
  return { type: type === 'pon' ? 'triplet' : 'kan', tiles: Array<TileKind>(size).fill(tile), open: true };
}

/** The tiles of the called groups. */
export const calledTiles = (calls: readonly Call[] = []): TileKind[] =>
  calls.flatMap((call) => calledMeld(call).tiles);

function standardReadings(hand: HandKinds, level: LevelConfig): StandardReading[] {
  const kans = hand.kans ?? [];
  const calls = (hand.calls ?? []).map(calledMeld);
  if (hand.concealed.length !== (level.melds - kans.length - calls.length) * 3 + 2) return [];

  const kanMelds: Meld[] = kans.map((kind) => ({ type: 'kan', tiles: [kind, kind, kind, kind] }));
  const counts = count(hand.concealed);
  const found = new Map<string, StandardReading>();

  counts.forEach((n, i) => {
    if (n < 2) return;
    const pair = ALL_KINDS[i]!;
    for (const melds of without(counts, [i, i], () => splitIntoMelds(counts))) {
      melds.sort(
        (a, b) => kindIndex(a.tiles[0]!) - kindIndex(b.tiles[0]!) || a.type.localeCompare(b.type),
      );
      const key = `${pair} ${melds.map(meldKey).join(' ')}`;
      found.set(key, { shape: 'standard', melds: [...kanMelds, ...calls, ...melds], pair });
    }
  });
  return [...found.values()];
}

function sevenPairsReadings(hand: HandKinds): SevenPairsReading[] {
  if (hand.kans?.length || hand.concealed.length !== 14) return [];
  const counts = count(hand.concealed);
  const pairs = ALL_KINDS.filter((_, i) => counts[i] === 2);
  return pairs.length === 7 ? [{ shape: 'seven-pairs', pairs }] : [];
}

function thirteenOrphansReadings(hand: HandKinds): ThirteenOrphansReading[] {
  if (hand.kans?.length || hand.concealed.length !== 14) return [];
  if (!hand.concealed.every(isTerminalOrHonour)) return [];
  const counts = count(hand.concealed);
  if (!ORPHAN_KINDS.every((kind) => counts[kindIndex(kind)]! > 0)) return [];
  const pair = ORPHAN_KINDS.find((kind) => counts[kindIndex(kind)] === 2)!;
  return [{ shape: 'thirteen-orphans', pair }];
}

/** Every reading of a complete hand under the level's shapes. Empty if it is not complete. */
export function readHand(hand: HandKinds, level: LevelConfig): Reading[] {
  return [
    ...standardReadings(hand, level),
    ...(level.sevenPairs ? sevenPairsReadings(hand) : []),
    ...(level.thirteenOrphans ? thirteenOrphansReadings(hand) : []),
  ];
}

export function isComplete(hand: HandKinds, level: LevelConfig): boolean {
  return readHand(hand, level).length > 0;
}

/**
 * Every reading of a complete hand, once for each different group the winning
 * tile can have completed. Empty if the hand is not complete or lacks the tile.
 */
export function winReadings(hand: HandKinds, winningTile: TileKind, level: LevelConfig): WinReading[] {
  if (!hand.concealed.includes(winningTile)) return [];

  return readHand(hand, level).flatMap((reading): WinReading[] => {
    if (reading.shape !== 'standard') return [reading];

    // Identical sequences are interchangeable, so each counts once.
    const melds = new Map<string, number>();
    reading.melds.forEach((meld, index) => {
      if (meld.type !== 'kan' && !meld.open && meld.tiles.includes(winningTile)) {
        melds.set(meldKey(meld), index);
      }
    });
    const completes: (number | 'pair')[] = [...melds.values()];
    if (reading.pair === winningTile) completes.push('pair');
    return completes.map((group) => ({ ...reading, completes: group }));
  });
}

/**
 * How the winning tile completed its group: an `open` (two-sided), `closed`
 * (middle) or `edge` (3 onto 1-2, 7 onto 8-9) wait on a sequence, a `single`
 * wait on the pair, or a `triplet`.
 */
export function waitOf(
  win: Extract<WinReading, { shape: 'standard' }>,
  winningTile: TileKind,
): 'open' | 'closed' | 'edge' | 'single' | 'triplet' {
  if (win.completes === 'pair') return 'single';
  const { type, tiles } = win.melds[win.completes]!;
  if (type !== 'sequence') return 'triplet';
  const low = rankOf(tiles[0]!);
  if (winningTile === tiles[1]) return 'closed';
  return (winningTile === tiles[0] && low === 7) || (winningTile === tiles[2] && low === 1)
    ? 'edge'
    : 'open';
}

/**
 * The kinds that would complete a hand that is one tile short, in hand order.
 * A kind the player already holds all four of is not a wait.
 */
export function winningTiles(hand: HandKinds, level: LevelConfig): TileKind[] {
  const kans = hand.kans ?? [];
  const held = count([...hand.concealed, ...calledTiles(hand.calls)]);
  return level.kinds.filter(
    (kind) =>
      !kans.includes(kind) &&
      held[kindIndex(kind)]! < COPIES_PER_KIND &&
      isComplete({ ...hand, concealed: [...hand.concealed, kind] }, level),
  );
}

export interface IncompleteHand {
  /** The most melds that can be made at once, kans included. */
  readonly melds: number;
  /** Whether a pair is left over beside that many melds. */
  readonly hasPair: boolean;
  /** For the player. */
  readonly message: string;
}

/** The most melds in the tiles, then whether a pair can sit beside them. */
function bestGroups(counts: Counts): { melds: number; hasPair: boolean } {
  const memo = new Map<string, number>();
  // A meld is worth 2 and the single pair 1, so melds always come first.
  const best = (pairUsed: boolean): number => {
    const i = counts.findIndex((n) => n > 0);
    if (i < 0) return 0;
    const key = `${counts.join('')}${pairUsed}`;
    const known = memo.get(key);
    if (known !== undefined) return known;

    let value = without(counts, [i], () => best(pairUsed)); // leave this tile out
    if (counts[i]! >= 3) {
      value = Math.max(value, 2 + without(counts, [i, i, i], () => best(pairUsed)));
    }
    if (startsSequence(counts, i)) {
      value = Math.max(value, 2 + without(counts, [i, i + 1, i + 2], () => best(pairUsed)));
    }
    if (!pairUsed && counts[i]! >= 2) {
      value = Math.max(value, 1 + without(counts, [i, i], () => best(true)));
    }
    memo.set(key, value);
    return value;
  };
  const value = best(false);
  return { melds: Math.floor(value / 2), hasPair: value % 2 === 1 };
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

/** Says what a hand that is not complete lacks. */
export function explainIncomplete(hand: HandKinds, level: LevelConfig): IncompleteHand {
  const groups = bestGroups(count(hand.concealed));
  const melds = groups.melds + (hand.kans?.length ?? 0) + (hand.calls?.length ?? 0);
  const { hasPair } = groups;

  const groupWord = (n: number) => (n === 1 ? 'group' : 'groups');
  const missing = level.melds - melds;
  const needs: string[] = [];
  if (missing > 0) {
    needs.push(`${NUMBER_WORDS[missing]} ${melds > 0 ? 'more ' : ''}${groupWord(missing)}`);
  }
  if (!hasPair) needs.push('a pair');

  const need = needs.length > 0 ? `Needs ${needs.join(' and ')}` : 'Not complete';
  const other = nearOtherShape(hand, level);
  return { melds, hasPair, message: `${need}${other}.` };
}

/** From how many pairs, or different orphans, the hand looks to be going for that shape. */
const NEAR_SEVEN_PAIRS = 5;
const NEAR_THIRTEEN_ORPHANS = 10;

/** For a hand going for Seven Pairs or Thirteen Orphans, melds are not what is missing. */
function nearOtherShape(hand: HandKinds, level: LevelConfig): string {
  if (hand.kans?.length || hand.concealed.length !== 14) return '';
  const counts = count(hand.concealed);

  const orphans = ORPHAN_KINDS.filter((kind) => counts[kindIndex(kind)]! > 0);
  if (level.thirteenOrphans && orphans.length >= NEAR_THIRTEEN_ORPHANS) {
    const lacking = ORPHAN_KINDS.filter((kind) => !orphans.includes(kind));
    const still =
      lacking.length > 0 ? lacking.map(tileName).join(', ') : 'a second orphan';
    return `, or ${still}`;
  }

  const pairs = counts.filter((n) => n >= 2).length;
  if (level.sevenPairs && pairs >= NEAR_SEVEN_PAIRS) {
    const lacking = 7 - pairs;
    return `, or ${NUMBER_WORDS[lacking]} new ${lacking === 1 ? 'pair' : 'pairs'}`;
  }
  return '';
}
