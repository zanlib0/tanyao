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

/** A weak gap block upgraded with one more tile beside it, then trimmed to two-sided. */
export const BETTER_BLOCK_EXAMPLE = { before: '46s', after: '467s', upgraded: '67s' } as const;

/** Single-block sequence shapes, best to keep first, with what finishes each. */
export const SHAPE_ORDER: readonly {
  readonly name: string;
  readonly shape: string;
  readonly waits: string;
  readonly why: string;
}[] = [
  { name: 'Two-sided', shape: '45s', waits: '36s', why: 'Two numbers finish it: up to 8 tiles.' },
  {
    name: 'Gap',
    shape: '46s',
    waits: '5s',
    why: 'One number finishes it: up to 4 tiles. Drawing a 3 or 7 upgrades it into a two-sided shape.',
  },
  {
    name: 'Edge',
    shape: '12s',
    waits: '3s',
    why: 'One number finishes it: up to 4 tiles. Drawing a 4 only upgrades it into a gap shape.',
  },
];

/** Two pairs span two blocks: either can become a triplet while the other stays your pair. */
export const TWO_PAIRS_SHAPE = { shape: '55p 88s', waits: '5p8s' } as const;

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

/** A closed, ready hand that already scores All Simples and Pinfu without riichi. */
export const DECLARE_EXAMPLE = '234m 678m 456p 45s 88p';

/** Calls, each with the hand left after the discard. */
export const CALL_ADVICE_EXAMPLES = {
  fast: { concealed: '234m 345s 67p 99s', called: '7z', own: '77z' },
  slow: { concealed: '13m 269p 47s 134z', called: '7z', own: '77z' },
} as const;

/** A player's discards after their riichi, the sideways one being the riichi discard. */
export const THEIR_DISCARDS = { tiles: '9m1z2s4p7z', riichi: 3 } as const;

/** The three suji lines of a suit: numbers three apart, linked by two-sided waits. */
export const SUJI_LINES: readonly (readonly [TileKind, TileKind, TileKind])[] = [
  ['1p', '4p', '7p'],
  ['2p', '5p', '8p'],
  ['3p', '6p', '9p'],
];

/** The middle tile from `THEIR_DISCARDS` and the two outer tiles paired with it. */
export const SUJI_TRAP_EXAMPLE = { middle: '4p', outer: ['1p', '7p'] } as const;

/** All four copies seen (a wall), and the numbers left with no sequence wait. */
export const FOUR_SEEN_EXAMPLES: readonly { readonly seen: TileKind; readonly safer: readonly TileKind[] }[] = [
  { seen: '2s', safer: ['1s'] },
  { seen: '8s', safer: ['9s'] },
  { seen: '3s', safer: ['1s', '2s'] },
  { seen: '7s', safer: ['8s', '9s'] },
];

/** A ready mangan hand worth pushing, and a slow, cheap hand to fold with tiles from `THEIR_DISCARDS`. */
export const PUSH_EXAMPLE = '23p 567p 999p 777z 44z';
export const FOLD_EXAMPLE = '136m 8m 49p 25s 8s 1346z';
