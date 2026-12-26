/** What the basics page shows: the least a newcomer needs to start a Baby hand. */
import type { TileKind } from './tiles';

/** Tiles in notation, and what they are called. */
export interface NamedTiles {
  readonly name: string;
  readonly tiles: string;
}

export const SUITS: readonly NamedTiles[] = [
  { name: 'Characters (man)', tiles: '123456789m' },
  { name: 'Dots (pin)', tiles: '123456789p' },
  { name: 'Bamboo (sou)', tiles: '123456789s' },
];

/** What a hand is made of. */
export const BASIC_GROUPS: readonly (NamedTiles & { readonly meaning: string })[] = [
  { name: 'Sequence', tiles: '456m', meaning: 'Three in a row, all in one suit.' },
  { name: 'Triplet', tiles: '222p', meaning: 'Three the same.' },
  { name: 'Pair', tiles: '77s', meaning: 'Two the same.' },
];

/** A complete Baby hand, group by group. */
export const COMPLETE_HAND: readonly NamedTiles[] = [
  { name: 'Sequence', tiles: '345p' },
  { name: 'Triplet', tiles: '666s' },
  { name: 'Sequence', tiles: '789s' },
  { name: 'Pair', tiles: '99p' },
];

/** One turn, which brings the hand a tile from complete. */
export const TURN: {
  readonly before: string;
  readonly drawn: TileKind;
  readonly after: string;
  readonly discarded: TileKind;
} = { before: '1m345p9p666s78s', drawn: '9s', after: '345p9p666s789s', discarded: '1m' };
