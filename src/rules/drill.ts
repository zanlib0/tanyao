/** The tile drill: the tiles that cannot be counted, and the order they are asked in. */
import type { Random } from './random';
import type { TileKind } from './tiles';

export interface DrillTile {
  readonly kind: TileKind;
  /** What the tile is, and the answer to press. No Japanese names. */
  readonly meaning: string;
  readonly mnemonic: string;
}

export interface DrillSet {
  readonly name: string;
  /** In the order the answers stand in. */
  readonly tiles: readonly DrillTile[];
}

const STROKES = 'Count the strokes.';

export const DRILL_SETS = {
  characters: {
    name: 'Characters',
    tiles: [
      { kind: '1m', meaning: '1', mnemonic: STROKES },
      { kind: '2m', meaning: '2', mnemonic: STROKES },
      { kind: '3m', meaning: '3', mnemonic: STROKES },
      { kind: '4m', meaning: '4', mnemonic: 'Four upright strokes, joined by two flat ones.' },
      { kind: '5m', meaning: '5', mnemonic: 'There is a 5 hidden in it, on the right.' },
      { kind: '6m', meaning: '6', mnemonic: 'A man with a six-pack: head, arms and two legs.' },
      { kind: '7m', meaning: '7', mnemonic: 'An upside-down 7 with a bar through it.' },
      { kind: '8m', meaning: '8', mnemonic: 'Two strokes, like the two holes of an 8.' },
      { kind: '9m', meaning: '9', mnemonic: 'Looks like an n, for nine.' },
    ],
  },
  dragons: {
    name: 'Dragons',
    tiles: [
      { kind: '5z', meaning: 'White', mnemonic: 'Left blank. Some sets draw a frame.' },
      { kind: '6z', meaning: 'Green', mnemonic: 'The busiest character. Black in some sets.' },
      { kind: '7z', meaning: 'Red', mnemonic: 'Red all over, as the name says.' },
    ],
  },
  winds: {
    name: 'Winds',
    tiles: [
      { kind: '1z', meaning: 'East', mnemonic: 'Three prongs at the bottom: an E on its side.' },
      { kind: '2z', meaning: 'South', mnemonic: 'The other one: not an E, W or N.' },
      { kind: '3z', meaning: 'West', mnemonic: 'Looks a bit like a W.' },
      { kind: '4z', meaning: 'North', mnemonic: 'Looks a bit like a backwards N.' },
    ],
  },
} as const satisfies Record<string, DrillSet>;

/**
 * The questions left after the first of them was missed. It comes back at a
 * random point, with at least two others before it while there are two.
 */
export function askAgain<T>(left: readonly T[], random: Random): T[] {
  const [missed, ...rest] = left;
  if (missed === undefined) return [];
  const soonest = Math.min(2, rest.length);
  const at = soonest + Math.floor(random() * (rest.length - soonest + 1));
  return [...rest.slice(0, at), missed, ...rest.slice(at)];
}
