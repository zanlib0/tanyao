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

test.each<[string, FuPiece, number, string, string | undefined]>([
  ['a sequence', { type: 'sequence', tiles: parseTiles('789m') }, 0, 'Sequences add 0 fu', undefined],
  [
    'a triplet completed by ron',
    triplet('55p', 'ron', '5p'),
    2,
    'Completed from a discard, so not concealed',
    'Base 2, nothing doubles it',
  ],
  [
    'the same of an honour',
    triplet('33z', 'ron', '3z'),
    4,
    'Completed from a discard, so not concealed',
    '2 × 2 honour',
  ],
  [
    'a triplet completed by tsumo',
    triplet('55p', 'self-draw', '5p'),
    4,
    'Concealed triplet of 5s',
    '2 × 2 concealed',
  ],
  [
    'a triplet complete before the ron',
    triplet('555p', 'ron'),
    4,
    'Concealed triplet of 5s',
    '2 × 2 concealed',
  ],
  [
    'a concealed triplet of 9s',
    triplet('999p', 'ron'),
    8,
    'Concealed triplet of 9s',
    '2 × 2 concealed × 2 terminal',
  ],
  [
    'an open simple triplet',
    { type: 'triplet', tiles: parseTiles('555p'), open: true, from: 'left' },
    2,
    'Open triplet of 5s',
    'Base 2, nothing doubles it',
  ],
  [
    'a Kan of 2s',
    { type: 'kan', tiles: parseTiles('2222s') },
    16,
    'Closed Kan of 2s',
    '2 × 2 concealed × 4 Kan',
  ],
  [
    'a Kan of dragons',
    { type: 'kan', tiles: parseTiles('5555z') },
    32,
    'Closed Kan of White dragons',
    '2 × 2 concealed × 2 honour × 4 Kan',
  ],
  ['a pair of dragons', pair('66z', 'west'), 2, 'Dragon pair', 'Dragons are always valued'],
  ['a pair of the seat wind', pair('33z', 'west'), 2, 'Seat wind pair', 'West is your seat wind'],
  ['a pair of the prevalent wind', pair('11z', 'west'), 2, 'Prevalent wind pair', 'East is the prevalent wind'],
  ['a pair of both', pair('11z', 'east'), 4, 'Seat and prevalent wind pair', 'East is both winds (2 + 2)'],
  [
    'a pair of another wind',
    pair('22z', 'west'),
    0,
    'Not a valued pair',
    'South is neither seat nor prevalent wind',
  ],
  ['a pair of 1s', pair('11s', 'east'), 0, 'Not a valued pair', 'Number pairs add 0 fu, even 1s and 9s'],
  ['a pair of 5s', pair('55s', 'east'), 0, 'Not a valued pair', 'Number pairs add 0 fu'],
  ['a gap wait', wait('46p', '5p'), 2, 'Gap wait', 'Only one tile kind completes 4-6 (5)'],
  ['a gap wait on an 8', wait('79p', '8p'), 2, 'Gap wait', 'Only one tile kind completes 7-9 (8)'],
  ['an edge wait on a 3', wait('12p', '3p'), 2, 'Edge wait', 'Only one tile kind completes 1-2 (3)'],
  ['an edge wait on a 7', wait('89p', '7p'), 2, 'Edge wait', 'Only one tile kind completes 8-9 (7)'],
  ['a pair wait', wait('4p', '4p'), 2, 'Pair wait', 'Only one tile kind completes the pair'],
  ['a two-sided wait', wait('45p', '6p'), 0, 'Two-sided wait', 'Two tile kinds complete 4-5 (3 or 6)'],
  ['a two-sided wait won with a 1', wait('23p', '1p'), 0, 'Two-sided wait', 'Two tile kinds complete 2-3 (1 or 4)'],
  ['a two-sided wait won with a 9', wait('78p', '9p'), 0, 'Two-sided wait', 'Two tile kinds complete 7-8 (6 or 9)'],
])('%s', (_, piece, fu, reason, working) => {
  expect(fuOfPiece(piece)).toEqual({ fu, reason, ...(working !== undefined && { working }) });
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
      expect(fuOfPiece(piece).reason).toMatch(piece.type === 'kan' ? /^Open Kan of / : /^Open triplet of /);
      expect(fuOfPiece(piece).working).toBeTruthy();
      seen.add(`${piece.type} ${piece.from}`);
    }
  }
  expect(seen.size).toBe(6);
});

test('a triplet completed by ron is not doubled as concealed, only as an honour or terminal', () => {
  expect(fuOfPiece(triplet('22p', 'ron', '2p')).working).toBe('Base 2, nothing doubles it');
  expect(fuOfPiece(triplet('55z', 'ron', '5z')).working).toBe('2 × 2 honour');
  expect(fuOfPiece(triplet('99p', 'ron', '9p')).working).toBe('2 × 2 terminal');
  expect(fuOfPiece(triplet('99p', 'self-draw', '9p')).working).toBe('2 × 2 concealed × 2 terminal');
});
