/** The 34 tile kinds, and the individual tiles made from them. */

export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type NumberSuit = 'm' | 'p' | 's'; // characters, dots, bamboo
export type Suit = NumberSuit | 'z'; // z: honours

/**
 * `1m`-`9m` characters, `1p`-`9p` dots, `1s`-`9s` bamboo, then honours:
 * `1z`-`4z` East South West North, `5z`-`7z` White Green Red.
 */
export type TileKind = `${Rank}${NumberSuit}` | `${1 | 2 | 3 | 4 | 5 | 6 | 7}z`;

/** One physical tile. `id` tells the four copies of a kind apart. */
export interface Tile {
  readonly id: number;
  readonly kind: TileKind;
}

export type Wind = 'east' | 'south' | 'west' | 'north';
export type Dragon = 'white' | 'green' | 'red';

export const COPIES_PER_KIND = 4;

export const WIND_TILES: Readonly<Record<Wind, TileKind>> = {
  east: '1z',
  south: '2z',
  west: '3z',
  north: '4z',
};

/** The other three seats, in turn order from the player's. */
export function opponentSeats(seat: Wind): Wind[] {
  const winds = Object.keys(WIND_TILES) as Wind[];
  const at = winds.indexOf(seat);
  return [...winds.slice(at + 1), ...winds.slice(0, at)];
}

export const DRAGON_TILES: Readonly<Record<Dragon, TileKind>> = {
  white: '5z',
  green: '6z',
  red: '7z',
};

const RANKS: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const SUITED_KINDS: readonly TileKind[] = (['m', 'p', 's'] as const).flatMap((suit) =>
  RANKS.map((rank): TileKind => `${rank}${suit}`),
);
export const WIND_KINDS: readonly TileKind[] = Object.values(WIND_TILES);
export const DRAGON_KINDS: readonly TileKind[] = Object.values(DRAGON_TILES);

/** All 34 kinds in hand order: characters, dots, bamboo, winds, dragons. */
export const ALL_KINDS: readonly TileKind[] = [...SUITED_KINDS, ...WIND_KINDS, ...DRAGON_KINDS];

const INDEX = new Map<string, number>(ALL_KINDS.map((kind, index) => [kind, index]));

export function isTileKind(value: string): value is TileKind {
  return INDEX.has(value);
}

/** Position in `ALL_KINDS`, 0-33. */
export function kindIndex(kind: TileKind): number {
  return INDEX.get(kind)!;
}

export function suitOf(kind: TileKind): Suit {
  return kind[1] as Suit;
}

/** 1-9 for suits; for honours the number in the notation, 1-7. */
export function rankOf(kind: TileKind): Rank {
  return Number(kind[0]) as Rank;
}

export function isHonour(kind: TileKind): boolean {
  return suitOf(kind) === 'z';
}

export function isWind(kind: TileKind): boolean {
  return isHonour(kind) && rankOf(kind) <= 4;
}

export function isDragon(kind: TileKind): boolean {
  return isHonour(kind) && rankOf(kind) >= 5;
}

/** A 1 or 9 of a suit. */
export function isTerminal(kind: TileKind): boolean {
  return !isHonour(kind) && (rankOf(kind) === 1 || rankOf(kind) === 9);
}

export function isTerminalOrHonour(kind: TileKind): boolean {
  return isHonour(kind) || isTerminal(kind);
}

export function compareKinds(a: TileKind, b: TileKind): number {
  return kindIndex(a) - kindIndex(b);
}

/** A new array in hand order. */
export function sortKinds(kinds: readonly TileKind[]): TileKind[] {
  return [...kinds].sort(compareKinds);
}

/** A new array in hand order; copies of a kind are ordered by id. */
export function sortTiles(tiles: readonly Tile[]): Tile[] {
  return [...tiles].sort((a, b) => compareKinds(a.kind, b.kind) || a.id - b.id);
}

/**
 * The dora named by an indicator: the next tile. Suits wrap 9 to 1, winds go
 * East > South > West > North > East, dragons White > Green > Red > White.
 */
export function doraFromIndicator(indicator: TileKind): TileKind {
  const cycle = isWind(indicator)
    ? WIND_KINDS
    : isDragon(indicator)
      ? DRAGON_KINDS
      : SUITED_KINDS.filter((kind) => suitOf(kind) === suitOf(indicator));
  return cycle[(cycle.indexOf(indicator) + 1) % cycle.length]!;
}

/** Tiles as dora runs through them from `first`: each names the next, and the last names the first. */
export function doraOrder(first: TileKind): TileKind[] {
  const order = [first];
  for (let kind = doraFromIndicator(first); kind !== first; kind = doraFromIndicator(kind)) order.push(kind);
  return order;
}
