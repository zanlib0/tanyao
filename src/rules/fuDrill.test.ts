/** Expected values are worked from the guide in issue #58. */
import { expect, test } from 'vitest';
import { dealFuPieces, fuOfPiece, PIECE_FU, type FuPiece } from './fuDrill';
import { parseTiles } from './notation';
import { createRandom } from './random';
import type { TileKind, Wind } from './tiles';

const triplet = (tiles: string, won: 'self-draw' | 'ron', winning?: TileKind): FuPiece => ({
  type: 'triplet',
  tiles: parseTiles(tiles),
  won,
  winning,
});
const pair = (tiles: string, seat: Wind): FuPiece => ({ type: 'pair', tiles: parseTiles(tiles), seat });
const wait = (tiles: string, winning: TileKind): FuPiece => ({
  type: 'wait',
  tiles: parseTiles(tiles),
  winning,
});

test.each<[string, FuPiece, number, boolean]>([
  ['a sequence', { type: 'sequence', tiles: parseTiles('789m') }, 0, false],
  ['a triplet completed by ron', triplet('55p', 'ron', '5p'), 2, true],
  ['the same of an honour', triplet('33z', 'ron', '3z'), 4, true],
  ['a triplet completed by tsumo', triplet('55p', 'self-draw', '5p'), 4, true],
  ['a triplet complete before the ron', triplet('555p', 'ron'), 4, true],
  ['a concealed triplet of 9s', triplet('999p', 'ron'), 8, true],
  ['an open simple triplet', { type: 'triplet', tiles: parseTiles('555p'), open: true, from: 'left' }, 2, true],
  ['a Kan of 2s', { type: 'kan', tiles: parseTiles('2222s') }, 16, true],
  ['a Kan of dragons', { type: 'kan', tiles: parseTiles('5555z') }, 32, true],
  ['a pair of dragons', pair('66z', 'west'), 2, true],
  ['a pair of the seat wind', pair('33z', 'west'), 2, true],
  ['a pair of the prevalent wind', pair('11z', 'west'), 2, true],
  ['a pair of both', pair('11z', 'east'), 4, true],
  ['a pair of another wind', pair('22z', 'west'), 0, true],
  ['a pair of 1s', pair('11s', 'east'), 0, true],
  ['a pair of 5s', pair('55s', 'east'), 0, true],
  ['a gap wait', wait('46p', '5p'), 2, true],
  ['a gap wait on an 8', wait('79p', '8p'), 2, true],
  ['an edge wait on a 3', wait('12p', '3p'), 2, true],
  ['an edge wait on a 7', wait('89p', '7p'), 2, true],
  ['a pair wait', wait('4p', '4p'), 2, true],
  ['a two-sided wait', wait('45p', '6p'), 0, true],
  ['a two-sided wait won with a 1', wait('23p', '1p'), 0, true],
  ['a two-sided wait won with a 9', wait('78p', '9p'), 0, true],
])('%s', (_, piece, fu, hasWorking) => {
  const result = fuOfPiece(piece);
  expect(result.fu).toBe(fu);
  expect(result.reason.trim().length).toBeGreaterThan(0);
  expect(result.working !== undefined).toBe(hasWorking);
  if (result.working?.includes(' × ')) {
    const product = result.working.split(' × ').reduce((all, part) => all * parseInt(part), 1);
    expect(product).toBe(fu);
  }
});

test('a round covers every rule and every answer, and explains each', () => {
  const random = createRandom(58);
  for (let round = 0; round < 300; round++) {
    const pieces = dealFuPieces(random);
    const worth = pieces.map((piece) => fuOfPiece(piece));
    expect(new Set(worth.map(({ fu }) => fu))).toEqual(new Set(PIECE_FU));
    const reasons = worth.map(({ reason }) => reason);
    for (const reason of [
      'Dragon pair',
      'Seat and prevalent wind pair',
      'Gap wait',
      'Edge wait',
      'Pair wait',
      'Two-sided wait',
    ]) {
      expect(reasons.filter((each) => each === reason)).toHaveLength(1);
    }
    expect(worth.map(({ fu }) => fu).sort((a, b) => a - b)).toEqual([
      0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 4, 4, 4, 4, 8, 8, 16, 16, 32,
    ]);
    for (const [index, { fu, working }] of worth.entries()) {
      if (pieces[index]!.type !== 'sequence') expect(working).toBeTruthy();
      if (!working?.includes(' × ')) continue;
      const product = working.split(' × ').reduce((all, part) => all * parseInt(part), 1);
      expect(product).toBe(fu);
    }
  }
});

test('a round asks about called triplets and open Kans, taken from anyone', () => {
  const random = createRandom(95);
  const seen = new Set<string>();
  for (let round = 0; round < 100; round++) {
    const called = dealFuPieces(random).filter(({ open }) => open);
    expect(called.map((piece) => fuOfPiece(piece).fu).sort((a, b) => a - b)).toEqual([2, 4, 8, 16]);
    for (const piece of called) {
      const result = fuOfPiece(piece);
      expect(result.reason.trim().length).toBeGreaterThan(0);
      expect(result.working).toBeTruthy();
      seen.add(`${piece.type} ${piece.from}`);
    }
  }
  expect(seen.size).toBe(6);
});

test('a triplet completed by ron is not doubled as concealed, only as an honour or terminal', () => {
  expect(fuOfPiece(triplet('22p', 'ron', '2p')).fu).toBe(2);
  expect(fuOfPiece(triplet('55z', 'ron', '5z')).fu).toBe(4);
  expect(fuOfPiece(triplet('99p', 'ron', '9p')).fu).toBe(4);
  expect(fuOfPiece(triplet('99p', 'self-draw', '9p')).fu).toBe(8);
});
