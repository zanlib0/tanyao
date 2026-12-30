/** What a call does to the table, step by step. The app never plays one: the guide shows it. */
import { parseTiles } from './notation';
import { CALL_EXAMPLES, type Opponent } from './tablePlay';
import type { Tile, TileKind } from './tiles';

export type CallKind = keyof typeof CALL_EXAMPLES;

/** Everyone at the table, as seen from your seat. */
export type Place = 'you' | Opponent;

/** The order of play, each to the right of the one before. */
export const TURN_ORDER: readonly Place[] = ['you', 'right', 'across', 'left'];

/** Whose discard each call may take, in the order they lie in a called group. */
const CALL_SOURCES: Readonly<Record<CallKind, readonly Opponent[]>> = {
  pon: ['left', 'across', 'right'],
  chii: ['left'],
};

export const callSources = (call: CallKind): readonly Opponent[] => CALL_SOURCES[call];

/** Who plays after a caller's discard, and who would have played before the caller but for the call. */
export function afterCall(from: Opponent): { next: Place; misses: readonly Place[] } {
  return { next: TURN_ORDER[1]!, misses: TURN_ORDER.slice(TURN_ORDER.indexOf(from) + 1) };
}

/** A hand that can make either of the calls shown, and what it discards after both. */
export const CALL_HAND_EXAMPLE: { hand: string; discard: TileKind } = {
  hand: '22678m55p23678s6z',
  discard: '6z',
};

/** What everyone has discarded before the tile that is taken. */
export const EARLIER_DISCARDS: Readonly<Record<Place, string>> = {
  you: '7z1m',
  right: '7z9p',
  across: '1p9m',
  left: '5z9s',
};

export const CALL_STEPS = ['thrown', 'taken', 'discarded', 'passed'] as const;
export type CallStep = (typeof CALL_STEPS)[number];

/** The table as you see it. */
export interface TableView {
  /** Your concealed tiles. */
  readonly hand: readonly Tile[];
  /** The tile just drawn, kept apart from the hand. */
  readonly drawn?: Tile;
  /** Your called group, once it is made. `added` is the fourth tile of an added Kan. */
  readonly group?: {
    readonly called: Tile;
    readonly own: readonly Tile[];
    readonly from: Opponent;
    readonly added?: Tile;
  };
  readonly closedKan?: readonly Tile[];
  /** How many tiles that player had discarded before the one in the group, if more followed it. */
  readonly gapAt?: number;
  readonly discards: Readonly<Record<Place, readonly Tile[]>>;
  /** The last tile discarded, while it still lies there. */
  readonly newest?: Tile;
  /** A Riichi discard, which lies sideways. */
  readonly riichi?: Tile;
  /** Once play has gone on. */
  readonly next?: Place;
  readonly misses: readonly Place[];
}

/** The table at one step of an example call. A tile keeps its id from step to step. */
export function callTable(call: CallKind, from: Opponent, step: CallStep): TableView {
  const at = CALL_STEPS.indexOf(step);
  let id = 0;
  const make = (kind: TileKind): Tile => ({ id: id++, kind });
  const hand = parseTiles(CALL_HAND_EXAMPLE.hand).map(make);
  const called = make(CALL_EXAMPLES[call].called);
  const discards = {
    you: parseTiles(EARLIER_DISCARDS.you).map(make),
    right: parseTiles(EARLIER_DISCARDS.right).map(make),
    across: parseTiles(EARLIER_DISCARDS.across).map(make),
    left: parseTiles(EARLIER_DISCARDS.left).map(make),
  };

  if (at < CALL_STEPS.indexOf('taken')) {
    discards[from].push(called);
    return { hand, discards, newest: called, misses: [] };
  }
  const take = (kind: TileKind) => hand.splice(hand.findIndex((tile) => tile.kind === kind), 1)[0]!;
  const group = { called, own: parseTiles(CALL_EXAMPLES[call].own).map(take), from };
  if (at < CALL_STEPS.indexOf('discarded')) return { hand, group, discards, misses: [] };

  const discard = take(CALL_HAND_EXAMPLE.discard);
  discards.you.push(discard);
  const view = { hand, group, discards, newest: discard };
  return step === 'passed' ? { ...view, ...afterCall(from) } : { ...view, misses: [] };
}
