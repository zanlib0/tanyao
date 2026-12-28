import { expect, test } from 'vitest';
import type { HandKinds } from './analysis';
import { distanceToReady, usefulKinds } from './distance';
import { getLevel } from './levels';
import { formatTiles, parseTiles } from './notation';
import { scoreHand } from './scoring';
import {
  BETTER_BLOCK_EXAMPLE,
  CALL_ADVICE_EXAMPLES,
  DECLARE_EXAMPLE,
  FOLD_EXAMPLE,
  FOUR_SEEN_EXAMPLES,
  joinsWith,
  LOOSE_TILES,
  PAIR_EXAMPLES,
  PUSH_EXAMPLE,
  SHAPE_ORDER,
  SIX_BLOCKS_EXAMPLE,
  SUJI_EXAMPLES,
  THEIR_DISCARDS,
  usefulCount,
} from './strategy';
import { sortKinds, SUITED_KINDS, type TileKind } from './tiles';

const riichi = getLevel('riichi');
const tiles = (notation: string) => parseTiles(notation.replaceAll(' ', ''));
const hand = (notation: string): HandKinds => ({ concealed: tiles(notation) });
const waits = (notation: string) => usefulKinds(hand(notation), riichi);
/** Three groups elsewhere, so that a shape and a pair make a ready hand. */
const GROUPS = '111z 222z 333z';
const PAIR = '55z';
const shapeWaits = (shape: string) => waits(`${GROUPS} ${shape.includes(' ') ? shape : `${shape} ${PAIR}`}`);
const shapeCount = (shape: string) =>
  usefulCount(hand(`${GROUPS} ${shape.includes(' ') ? shape : `${shape} ${PAIR}`}`), riichi);

test('six blocks: only the edge, the sixth, is worth letting go', () => {
  const six = tiles(SIX_BLOCKS_EXAMPLE);
  const outcomes = [...new Set(six)].map((tile) => {
    const rest = { concealed: six.toSpliced(six.indexOf(tile), 1) };
    return { tile, away: distanceToReady(rest, riichi), useful: usefulCount(rest, riichi) };
  });
  const nearest = Math.min(...outcomes.map(({ away }) => away));
  const closest = outcomes.filter(({ away }) => away === nearest);
  const most = Math.max(...closest.map(({ useful }) => useful));
  expect(closest.filter(({ useful }) => useful === most).map(({ tile }) => tile)).toEqual(['8s', '9s']);
});

test('a tile beside a gap gives it more ways to finish', () => {
  expect(shapeWaits(BETTER_BLOCK_EXAMPLE.before)).toEqual(['5s']);
  expect(waits(`${GROUPS} ${PAIR} ${BETTER_BLOCK_EXAMPLE.after}`)).toEqual(expect.arrayContaining(['5s', '8s']));
});

test('the shapes are in order, and only a gap turns two-sided in one draw', () => {
  expect(SHAPE_ORDER.map(({ shape }) => shapeCount(shape))).toEqual([8, 4, 4, 4]);
  for (const { shape, waits: shown } of SHAPE_ORDER) expect(shapeWaits(shape)).toEqual(tiles(shown));
  /** The most tiles that finish any two left after a draw that does not finish the shape. */
  const bestAfterDraw = (shape: string) => {
    const held = tiles(shape);
    const draws = SUITED_KINDS.filter((kind) => kind.endsWith('s') && !shapeWaits(shape).includes(kind));
    return Math.max(
      ...draws
        .flatMap((drawn) => held.map((kept) => formatTiles(sortKinds([kept, drawn]))))
        // Only those that leave the hand ready are shapes.
        .filter((pairing) => distanceToReady(hand(`${GROUPS} ${PAIR} ${pairing}`), riichi) === 0)
        .map(shapeCount),
    );
  };
  expect(bestAfterDraw('46s')).toBe(8);
  expect(bestAfterDraw('12s')).toBe(4);
});

test('loose tiles are kept by how many tiles join them', () => {
  expect(LOOSE_TILES.map((kind) => joinsWith(kind, riichi).length)).toEqual([5, 4, 3, 1]);
  const count = (rank: number) => joinsWith(`${rank}p` as TileKind, riichi).length;
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(count)).toEqual([3, 4, 5, 5, 5, 5, 5, 4, 3]);
});

test('two pairs keep more useful tiles than one or three, a tile apart', () => {
  const counts = PAIR_EXAMPLES.map((example) => {
    expect(tiles(example.hand)).toHaveLength(13);
    expect(distanceToReady(hand(example.hand), riichi)).toBe(1);
    return usefulCount(hand(example.hand), riichi);
  });
  expect(counts).toEqual([16, 20, 14]);
});

test('the Riichi example is closed and ready', () => {
  expect(tiles(DECLARE_EXAMPLE)).toHaveLength(13);
  expect(distanceToReady(hand(DECLARE_EXAMPLE), riichi)).toBe(0);
});

test('the good call leaves a ready hand with a yaku, the bad one is still far off', () => {
  const after = ({ concealed, called }: (typeof CALL_ADVICE_EXAMPLES)['fast' | 'slow']) => ({
    concealed: tiles(concealed),
    calls: [{ type: 'pon' as const, tile: called }],
    // The distance counts a called group as one already made.
    kans: [called],
  });
  const { fast, slow } = CALL_ADVICE_EXAMPLES;
  expect(tiles(fast.concealed)).toHaveLength(10);
  expect(tiles(slow.concealed)).toHaveLength(10);
  const { concealed, calls, kans } = after(fast);
  expect(distanceToReady({ concealed, kans }, riichi)).toBe(0);
  for (const wait of usefulKinds({ concealed, kans }, riichi)) {
    const score = scoreHand(
      { concealed: [...concealed, wait], calls },
      wait,
      { selfDrawn: false, riichi: false, seat: 'south' },
      riichi,
    );
    expect(score!.yaku.map(({ id }) => id)).toContain('yakuhai-dragon');
  }
  expect(distanceToReady(after(slow), riichi)).toBeGreaterThanOrEqual(3);
});

test('every suji tile is safe from every two-sided shape, and from nothing else', () => {
  const twoSided = (suit: string) => [2, 3, 4, 5, 6, 7].map((low) => `${low}${low + 1}${suit}`);
  for (const { discarded, safer } of SUJI_EXAMPLES) {
    const thrown = tiles(discarded);
    for (const tile of tiles(safer)) {
      const winning = twoSided('p').map(shapeWaits).filter((kinds) => kinds.includes(tile));
      expect(winning.length).toBeGreaterThan(0);
      for (const kinds of winning) expect(kinds.some((kind) => thrown.includes(kind))).toBe(true);
    }
  }
  // After their 4p, a 7p can still win on an edge, a gap, a pair or a single tile.
  for (const shape of [`89p ${PAIR}`, `68p ${PAIR}`, '77p 55z', '456p 7p']) {
    const kinds = waits(`${GROUPS} ${shape}`);
    expect(kinds).toContain('7p');
    expect(kinds).not.toContain('1p');
  }
  // One of the two is not enough for a 4: their 1p alone leaves 56p waiting on it.
  expect(shapeWaits('56p')).toEqual(['4p', '7p']);
  expect(shapeWaits('23p')).toEqual(['1p', '4p']);
});

test('with four of a number seen, no sequence shape can win on the safer tiles, though a pair can', () => {
  for (const { seen, safer } of FOUR_SEEN_EXAMPLES) {
    const suit = seen[1]!;
    const shapes = [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .flatMap((low) => [low + 1, low + 2].filter((high) => high <= 9).map((high) => `${low}${high}`))
      .filter((ranks) => !ranks.includes(seen[0]!));
    for (const tile of tiles(safer)) {
      for (const ranks of shapes) expect(shapeWaits(`${ranks}${suit}`)).not.toContain(tile);
      expect(waits(`${GROUPS} 55z ${tile}${tile}`)).toContain(tile);
    }
  }
});

test('the hand to push is ready, and the one to fold is far off and holds their discards', () => {
  expect(tiles(PUSH_EXAMPLE)).toHaveLength(13);
  expect(distanceToReady(hand(PUSH_EXAMPLE), riichi)).toBe(0);
  expect(tiles(FOLD_EXAMPLE)).toHaveLength(13);
  expect(distanceToReady(hand(FOLD_EXAMPLE), riichi)).toBeGreaterThanOrEqual(3);
  const safe = tiles(THEIR_DISCARDS.tiles);
  expect(tiles(FOLD_EXAMPLE).filter((kind) => safe.includes(kind))).not.toHaveLength(0);
});

test('their Riichi discard is one of those shown', () => {
  expect(THEIR_DISCARDS.riichi).toBeLessThan(tiles(THEIR_DISCARDS.tiles).length);
});
