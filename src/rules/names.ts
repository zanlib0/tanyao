import type { LevelConfig } from './levels';
import { opponentSeats, rankOf, suitOf, type TileKind, type Wind } from './tiles';

const RANK_READINGS = ['ii', 'ryan', 'san', 'suu', 'uu', 'roo', 'chii', 'paa', 'kyuu'];
const SUIT_READINGS = { m: 'man', p: 'pin', s: 'sou' } as const;
const HONOUR_NAMES = [
  '(East) ton',
  '(South) nan',
  '(West) shaa',
  '(North) pei',
  '(White) haku',
  '(Green) hatsu',
  '(Red) chun',
];

/** The name shown and read out for a tile, e.g. `(7) chii-man`, `(East) ton`. */
export function tileName(kind: TileKind): string {
  const suit = suitOf(kind);
  const rank = rankOf(kind);
  if (suit === 'z') return HONOUR_NAMES[rank - 1]!;
  return `(${rank}) ${RANK_READINGS[rank - 1]!}-${SUIT_READINGS[suit]}`;
}

/** The name of a seat, e.g. `East`. */
export function windName(wind: Wind): string {
  return wind[0]!.toUpperCase() + wind.slice(1);
}

/** Where the opponents sit, in the order they play after the player. */
const POSITIONS = [
  { name: 'Right', from: 'the right', discards: 'Discards on the right' },
  { name: 'Across', from: 'across', discards: 'Discards across' },
  { name: 'Left', from: 'the left', discards: 'Discards on the left' },
] as const;

/** What an opponent is called: by seat where the level has winds, otherwise by position. */
export function opponentName(
  level: LevelConfig,
  player: Wind,
  seat: Wind,
): { readonly name: string; readonly from: string; readonly discards: string } {
  if (level.seats.length > 1) {
    const name = windName(seat);
    return { name, from: name, discards: `${name}’s discards` };
  }
  return POSITIONS[opponentSeats(player).indexOf(seat)]!;
}
