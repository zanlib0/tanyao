/** What a hand at a real table needs beyond what the app plays: the Baby sheet's rules. */
import { usefulKinds } from './distance';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import type { TileKind } from './tiles';

export const STARTING_POINTS = 25000;

/** The point sticks of a set, smallest first. */
export const POINT_STICKS = [100, 1000, 5000, 10000] as const;

export type PointStick = (typeof POINT_STICKS)[number];

/** The stick put down with Riichi. */
export const RIICHI_STICK: PointStick = 1000;

/** How many discards make a row. */
export const DISCARD_ROW = 6;

/** A player's discards, and which of them was the Riichi discard. */
export const DISCARDS_EXAMPLE = { tiles: '1m9p1s9m2p8s1p7m3s', riichi: 7 };

/** A ready hand, group by group, and what completes it. */
export const READY_EXAMPLE = '345p 222s 78s 99p';

export const readyExampleWaits = (): TileKind[] =>
  usefulKinds({ concealed: parseTiles(READY_EXAMPLE.replaceAll(' ', '')) }, getLevel('baby'));

/** Another player, as seen from your seat. Play passes to your right. */
export type Opponent = 'left' | 'across' | 'right';

/** Which tile of a called group lies sideways, saying who it was taken from. */
export const CALLED_AT: Readonly<Record<Opponent, number>> = { left: 0, across: 1, right: 2 };

/** A Pon and a Chii: the tile taken, and the two from the hand. */
export const CALL_EXAMPLES: Readonly<Record<'pon' | 'chii', { called: TileKind; own: string }>> = {
  pon: { called: '5p', own: '55p' },
  chii: { called: '4s', own: '23s' },
};

/** The same open hand with two different called groups: only one can win. */
export const OPEN_HAND_EXAMPLES = { concealed: '456p 678s 234s 55p', none: '999m', simple: '222m' };

/**
 * A ready hand in furiten: one of its waits is among its own discards, so the
 * other, thrown by another player, cannot be taken.
 */
export const FURITEN_EXAMPLE = {
  hand: '234m 567p 456p 88m 67s',
  discards: '9m1p5s9s7z',
  thrown: '8s',
} as const;

/** Four of a tile in the hand after a draw, and the rest of it: before and after the closed Kan. */
export const CLOSED_KAN_EXAMPLE = {
  before: '234m 567p 88p 45s 7777z',
  replacement: '3s',
} as const;

/** What the players who are not ready pay, all together, to those who are. */
const DRAW_POOL = 3000;

/** What a draw pays among four players, `ready` of them ready. */
export function drawPayments(ready: number): { gets: number; pays: number } {
  if (ready === 0 || ready === 4) return { gets: 0, pays: 0 };
  return { gets: DRAW_POOL / ready, pays: DRAW_POOL / (4 - ready) };
}
