/** Furiten from the other side of the table: which of your tiles are safe from Across, and why. The guide shows it. */
import { winningTiles } from './analysis';
import type { Place, TableView } from './calls';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { scoreHand } from './scoring';
import type { Opponent } from './tablePlay';
import { ALL_KINDS, COPIES_PER_KIND, isHonour, kindIndex, rankOf, sortKinds, type Tile, type TileKind } from './tiles';
import type { YakuId } from './yaku';

const level = getLevel('family');

/** The hand you ask about, the same at every step: you discard what you draw. */
export const FURITEN_HAND_EXAMPLE = '23678m569p1134s7z';

/** What each step adds to the discards, in the order of play. */
const PLAY: readonly (readonly (readonly [by: Place, kind: TileKind, riichi?: 'riichi'])[])[] = [
  // The 9 is not Across's newest: waiting on it, they would have won by drawing it.
  [['you', '6z'], ['right', '6z'], ['across', '9p'], ['left', '9s'], ['you', '9s'], ['right', '1p'], ['across', '1m']],
  [['left', '5p']],
  [['you', '9m'], ['right', '6z'], ['across', '8s']],
  // Across draws once more after the 5, which stays safe.
  [
    ['left', '9s'], ['you', '1p'], ['right', '9m'], ['across', '7s', 'riichi'],
    ['left', '5p'], ['you', '1m'], ['right', '1m'], ['across', '6z'],
  ],
];

export const FURITEN_STEPS = PLAY.length;

interface Played {
  readonly by: Place;
  readonly tile: Tile;
  readonly riichi: boolean;
}

const yourHand: readonly Tile[] = parseTiles(FURITEN_HAND_EXAMPLE).map((kind, id) => ({ id, kind }));

const played: readonly (readonly Played[])[] = PLAY.map((step, at) => {
  const before = yourHand.length + PLAY.slice(0, at).flat().length;
  return step.map(([by, kind, riichi], index) => ({ by, tile: { id: before + index, kind }, riichi: !!riichi }));
});

const byAcross = (discards: readonly Played[]) => discards.filter(({ by }) => by === 'across');
const tileOf = ({ tile }: Played) => tile;

/** The table at a step, and what Across is about to discard in the next one. */
export function furitenTable(step: number): TableView & { readonly coming: readonly Tile[] } {
  const all = played.slice(0, step + 1).flat();
  const of = (place: Place) => all.filter(({ by }) => by === place).map(tileOf);
  return {
    hand: yourHand,
    discards: { you: of('you'), right: of('right'), across: of('across'), left: of('left') },
    // The first step starts on a table already in play.
    newest: step > 0 ? all.at(-1)!.tile : undefined,
    riichi: all.find(({ riichi }) => riichi)?.tile,
    misses: [],
    coming: byAcross(played[step + 1] ?? []).map(tileOf),
  };
}

/** A tile Across let go, which makes any hand of theirs that waits on it furiten. */
export interface LetGo {
  /** Discarded, or not called Ron on: before their next draw, or since their Riichi. */
  readonly how: 'discarded' | 'passed' | 'passed-after-riichi';
  readonly tile: Tile;
  /** Who discarded it, if they passed it up. */
  readonly from?: Opponent | 'you';
}

/**
 * What Across has let go by a step, their own discards first, and the tiles they cannot
 * be waiting on: drawing one would have won, and they discarded it from the hand they have now.
 */
function history(step: number): { letGo: readonly LetGo[]; notWaits: readonly TileKind[]; riichi: boolean } {
  const all = played.slice(0, step + 1).flat();
  const riichi = all.some((discard) => discard.riichi);
  // Their hand has stayed as it is since this discard.
  const since = all.indexOf(riichi ? all.find((discard) => discard.riichi)! : byAcross(all).at(-1)!);
  const passed = all.slice(since).flatMap(({ by, tile }): LetGo[] =>
    by === 'across' ? [] : [{ how: riichi ? 'passed-after-riichi' : 'passed', tile, from: by }],
  );
  return {
    letGo: [...byAcross(all).map(({ tile }): LetGo => ({ how: 'discarded', tile })), ...passed],
    notWaits: byAcross(all.slice(since)).map(({ tile }) => tile.kind),
    riichi,
  };
}

/** The end of a ready hand that waits, and all it waits on. */
interface WaitingShape {
  readonly tiles: readonly TileKind[];
  readonly waits: readonly TileKind[];
}

/** Two tiles that wait on `kind` to make a sequence, two-sided ones first. */
function sequenceShapes(kind: TileKind): WaitingShape[] {
  if (isHonour(kind)) return [];
  const rank = rankOf(kind);
  const up = (by: number) => ALL_KINDS[kindIndex(kind) + by]!;
  const shapes: WaitingShape[] = [];
  if (rank <= 7) shapes.push({ tiles: [up(1), up(2)], waits: rank <= 6 ? [kind, up(3)] : [kind] });
  if (rank >= 3) shapes.push({ tiles: [up(-2), up(-1)], waits: rank >= 4 ? [up(-3), kind] : [kind] });
  if (rank >= 2 && rank <= 8) shapes.push({ tiles: [up(-1), up(1)], waits: [kind] });
  return shapes.sort((a, b) => b.waits.length - a.waits.length);
}

/** What the rest of Across's hand is made of. The first that fit are used. */
const GROUPS = ['456m', '234p', '456s', '555z', '222s', '345m', '333p', '234s'].map(parseTiles);
const PAIRS: readonly TileKind[] = ['2s', '8p', '4m', '3p', '5z'];

/** Ready hands that wait on `kind`, group by group, the shape that waits last. */
function* readyHands(kind: TileKind): Generator<{ groups: readonly (readonly TileKind[])[]; waits: readonly TileKind[] }> {
  const pairs = PAIRS.filter((pair) => pair !== kind).map((pair): TileKind[] => [pair, pair]);
  const shapes = [
    ...sequenceShapes(kind).flatMap(({ tiles, waits }) => pairs.map((pair) => ({ rest: [pair], tiles, waits }))),
    // Either of two pairs can become the triplet.
    ...pairs.map((pair) => ({ rest: [], tiles: [...pair, kind, kind], waits: [pair[0]!, kind] })),
    ...GROUPS.map((group) => ({ rest: [group], tiles: [kind], waits: [kind] })),
  ];
  for (const { rest, tiles, waits } of shapes) {
    for (const [i, first] of GROUPS.entries()) {
      for (const [j, second] of GROUPS.entries()) {
        for (const third of GROUPS.slice(j + 1)) {
          if (i < j) yield { groups: [first, second, third, ...rest, tiles], waits };
        }
      }
    }
  }
}

const count = (kinds: readonly TileKind[], kind: TileKind) => kinds.filter((other) => other === kind).length;

export interface FuritenAnswer {
  /** A hand Across may have, group by group, the shape that waits last. */
  readonly groups: readonly (readonly TileKind[])[];
  /** Everything it waits on, the tile asked about included. */
  readonly waits: readonly TileKind[];
  /** What its win on the tile would score. */
  readonly yaku: readonly YakuId[];
  /** Why Across could not Ron. Without it, they could. */
  readonly furiten?: LetGo;
}

/**
 * A hand of Across's that waits on `kind` at a step: one that could Ron it if there is any,
 * and a furiten one only where every hand waiting on it is.
 */
export function askFuriten(step: number, kind: TileKind): FuritenAnswer {
  const { letGo, notWaits, riichi } = history(step);
  const { discards } = furitenTable(step);
  const seen = [...yourHand, ...Object.values(discards).flat()].map((tile) => tile.kind);
  const own = discards.across.map((tile) => tile.kind);
  // Let go itself, it bars every hand that waits on it. Otherwise a hand barred by another wait is passed over.
  const furiten = letGo.find(({ tile }) => tile.kind === kind);

  for (const { groups, waits } of readyHands(kind)) {
    if (waits.some((wait) => notWaits.includes(wait))) continue;
    if (!furiten && letGo.some(({ tile }) => waits.includes(tile.kind))) continue;
    const concealed = groups.flat();
    const possible = concealed.every(
      (held) => !own.includes(held) && count(concealed, held) + count(seen, held) <= COPIES_PER_KIND,
    );
    if (!possible) continue;
    // The rest of the hand adds no waits to those the shape shows.
    const real = winningTiles({ concealed }, level);
    if (real.join() !== sortKinds(waits).join()) continue;
    const score = scoreHand({ concealed: [...concealed, kind] }, kind, { selfDrawn: false, riichi }, level)!;
    if (score.yaku.length === 0) continue;
    return { groups, waits: real, yaku: score.yaku.map(({ id }) => id), ...(furiten && { furiten }) };
  }
  throw new Error(`No hand for Across waits on ${kind} at step ${step}`);
}
