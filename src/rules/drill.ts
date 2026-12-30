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
  /** Notes above the mnemonics in the guide, one string to a paragraph. */
  readonly notes: readonly string[];
  /** In the order the answers stand in. */
  readonly tiles: readonly DrillTile[];
}

const STROKES = 'Count the strokes.';

export const DRILL_SETS = {
  characters: {
    name: 'Characters',
    notes: [
      'While bamboo and dot tiles are generally quite easy to memorise (just count the elements), the character tiles are more complicated because they use Chinese numerals to represent numbers.',
      'The red character 萬 in the bottom half of the tile is the same on all of them and means ten thousand.',
      'Below are some mnemonics to help you remember the individual character tiles.'
    ],
    tiles: [
      { kind: '1m', meaning: '1', mnemonic: STROKES },
      { kind: '2m', meaning: '2', mnemonic: STROKES },
      { kind: '3m', meaning: '3', mnemonic: STROKES },
      { kind: '4m', meaning: '4', mnemonic: 'Has four upright strokes.' },
      { kind: '5m', meaning: '5', mnemonic: 'There is a 5 hidden in it, on the right.' },
      { kind: '6m', meaning: '6', mnemonic: 'A man with a six-pack: head, arms and two legs.' },
      { kind: '7m', meaning: '7', mnemonic: 'An upside-down 7 with a bar through it.' },
      { kind: '8m', meaning: '8', mnemonic: 'Two strokes like the two holes of an 8.' },
      { kind: '9m', meaning: '9', mnemonic: 'Looks a bit like the letter n, for nine.' },
    ],
  },
  dragons: {
    name: 'Dragons',
    notes: [
      'Dragons are distinctive, coloured tiles. They cannot form sequences, only triplets or pairs.'
    ],
    tiles: [
      { kind: '5z', meaning: 'White', mnemonic: 'Blank in Japanese sets. In Chinese sets, sometimes it has a rectangular frame around nothing.' },
      { kind: '6z', meaning: 'Green', mnemonic: 'In some Japanese sets it\'s printed in black, which makes it more difficult to distinguish from wind tiles. It\'s the busiest character.' },
      { kind: '7z', meaning: 'Red', mnemonic: 'Also printed in black in some sets.' },
    ],
  },
  winds: {
    name: 'Winds',
    notes: [
      'Tiles representing cardinal directions are usually called "winds," they\'re usually printed in blue or black.'
    ],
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
