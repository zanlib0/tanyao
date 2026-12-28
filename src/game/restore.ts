/**
 * A hand as its address and history entry leave it: the moves are in the
 * address, so that a link shows the same position, and the player's own order
 * of tiles is in the entry, so that a link shows them as dealt.
 */
import {
  replayMoves,
  startPlay,
  type Deal,
  type LevelConfig,
  type RoundState,
} from '../rules';
import { readEntry } from './address';
import { isOrderOf, reconcile } from './order';
import { urlFor, type RoundSpec } from './session';

/** The order kept with an entry, under the address it belongs to. */
export const keptOrder = (address: string, order: readonly number[]) => ({
  tiles: { at: address, order },
});

export interface Restored {
  readonly state: RoundState;
  /** The moves that led there: none if the hand starts from the beginning. */
  readonly moves: string;
  readonly order: readonly number[];
  /** Moves have been made, or this entry has shown the hand before: it is not being dealt. */
  readonly resumed: boolean;
}

const idsOf = ({ hand, drawn }: RoundState) => ({
  hand: hand.map((tile) => tile.id),
  drawn: drawn?.id ?? null,
});

export function restoreHand(level: LevelConfig, deal: Deal, spec: RoundSpec): Restored {
  const replayed = spec.moves ? replayMoves(level, deal, spec.moves) : null;
  const states = replayed ?? [startPlay(level, deal)];
  const moves = replayed ? spec.moves! : '';
  const state = states.at(-1)!;

  const kept = readEntry().state?.tiles as { at?: string; order?: unknown } | undefined;
  const { hand, drawn } = idsOf(state);
  const seen = kept?.at === urlFor({ ...spec, moves });
  const order =
    seen && isOrderOf(kept.order, hand, drawn)
      ? (kept.order as number[])
      : // As the tiles would lie had none been moved.
        states.reduce(
          (before, each) => reconcile(before, idsOf(each).hand, each.drawn?.id ?? null),
          deal.hand.map((tile) => tile.id),
        );
  return { state, moves, order, resumed: seen || moves !== '' };
}
