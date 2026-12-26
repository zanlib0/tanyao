import { rankOf, suitOf, type TileKind, type Wind } from './tiles';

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
