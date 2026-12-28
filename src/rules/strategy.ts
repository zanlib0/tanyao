/** The hands the strategy page shows, and what it counts in them. */
import { usefulKinds } from './distance';
import type { HandKinds } from './analysis';
import type { LevelConfig } from './levels';
import { COPIES_PER_KIND, isHonour, rankOf, suitOf, type TileKind } from './tiles';

/** How many unseen tiles would bring the hand closer, counting only the hand as seen. */
export const usefulCount = (hand: HandKinds, level: LevelConfig): number =>
  usefulKinds(hand, level).reduce(
    (sum, kind) => sum + COPIES_PER_KIND - hand.concealed.filter((held) => held === kind).length,
    0,
  );

/** Fourteen tiles in six blocks: the last is one too many. */
export const SIX_BLOCKS_EXAMPLE = '234m 678m 45p 77p 34s 89s';

/** A weak shape, and the same with one more tile beside it. */
export const BETTER_BLOCK_EXAMPLE = { before: '46s', after: '467s' } as const;

/** Shapes of one or two pairs of tiles, the best to keep first, with what finishes each. */
export const SHAPE_ORDER: readonly {
  readonly name: string;
  readonly shape: string;
  readonly waits: string;
  readonly why: string;
}[] = [
  { name: 'Two-sided', shape: '45s', waits: '36s', why: 'Two numbers finish it: up to 8 tiles.' },
  {
    name: 'Two pairs',
    shape: '55p 88s',
    waits: '5p8s',
    why: 'Up to 4 tiles. Either can be the triplet, the other your pair, and Pon takes from anyone.',
  },
  { name: 'Gap', shape: '46s', waits: '5s', why: 'Up to 4 tiles. A 3 or a 7 makes it two-sided.' },
  { name: 'Edge', shape: '12s', waits: '3s', why: 'Up to 4 tiles. A 4 only makes it a gap.' },
];

/** Loose tiles, the best to keep first. */
export const LOOSE_TILES: readonly TileKind[] = ['5m', '2p', '9s', '3z'];

/** The tiles that make a pair with it, or two of a sequence. */
export function joinsWith(kind: TileKind, level: LevelConfig): TileKind[] {
  return level.kinds.filter(
    (other) =>
      other === kind ||
      (!isHonour(kind) && suitOf(other) === suitOf(kind) && Math.abs(rankOf(other) - rankOf(kind)) <= 2),
  );
}

/** One hand, a tile apart, with one, two and three pairs. */
export const PAIR_EXAMPLES: readonly { readonly pairs: 'One' | 'Two' | 'Three'; readonly hand: string }[] = [
  { pairs: 'One', hand: '234m 678p 67m 34s 99p 4z' },
  { pairs: 'Two', hand: '234m 678p 67m 334s 99p' },
  { pairs: 'Three', hand: '234m 678p 66m 334s 99p' },
];

/** A closed, ready hand to declare Riichi with. */
export const DECLARE_EXAMPLE = '123m 456p 789s 45m 77z';

/** Calls, each with the hand left after the discard. */
export const CALL_ADVICE_EXAMPLES = {
  fast: { concealed: '234m 345s 67p 55p', called: '7z', own: '77z' },
  slow: { concealed: '13m 269p 47s 134z', called: '7z', own: '77z' },
} as const;

/** A player's discards after their Riichi, the sideways one being the Riichi discard. */
export const THEIR_DISCARDS = { tiles: '9m1z2s4p7z', riichi: 3 } as const;

/** What their discards make safer against a two-sided shape, in one suit. */
export const SUJI_EXAMPLES: readonly { readonly discarded: string; readonly safer: string }[] = [
  { discarded: '4p', safer: '17p' },
  { discarded: '5p', safer: '28p' },
  { discarded: '6p', safer: '39p' },
  { discarded: '17p', safer: '4p' },
];

/** All four copies seen, and the numbers that leaves fewer ways to win on. */
export const FOUR_SEEN_EXAMPLES: readonly { readonly seen: TileKind; readonly safer: string }[] = [
  { seen: '3s', safer: '12s' },
  { seen: '7s', safer: '89s' },
];

/** A hand to push with and one to fold, the second with a tile from `THEIR_DISCARDS`. */
export const PUSH_EXAMPLE = '234m 345s 67p 99s 555z';
export const FOLD_EXAMPLE = '136m 8m 49p 25s 8s 1346z';
