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
  SUJI_LINES,
  SUJI_TRAP_EXAMPLE,
  THEIR_DISCARDS,
  TWO_PAIRS_SHAPE,
  usefulCount,
} from './strategy';
import { rankOf, sortKinds, SUITED_KINDS, suitOf, type TileKind, type Wind } from './tiles';

const riichi = getLevel('riichi');
const SEATS: readonly Wind[] = ['east', 'south', 'west', 'north'];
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

test('a tile beside a gap upgrades it to a two-sided shape with twice the waits', () => {
  expect(shapeWaits(BETTER_BLOCK_EXAMPLE.before)).toEqual(['5s']);
  expect(shapeCount(BETTER_BLOCK_EXAMPLE.before)).toBe(4);
  expect(waits(`${GROUPS} ${PAIR} ${BETTER_BLOCK_EXAMPLE.after}`)).toEqual(['5s', '8s']);
  expect(shapeWaits(BETTER_BLOCK_EXAMPLE.upgraded)).toEqual(['5s', '8s']);
  expect(shapeCount(BETTER_BLOCK_EXAMPLE.upgraded)).toBe(8);
});

test('single-block shapes are ranked in order, and only a gap turns two-sided in one draw', () => {
  expect(SHAPE_ORDER.map(({ name }) => name)).toEqual(['Two-sided', 'Gap', 'Edge']);
  for (const { shape } of SHAPE_ORDER) expect(tiles(shape)).toHaveLength(2);
  expect(SHAPE_ORDER.map(({ shape }) => shapeCount(shape))).toEqual([8, 4, 4]);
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

test('two pairs span two blocks and wait on up to 4 tiles', () => {
  expect(tiles(TWO_PAIRS_SHAPE.shape)).toHaveLength(4);
  expect(shapeWaits(TWO_PAIRS_SHAPE.shape)).toEqual(tiles(TWO_PAIRS_SHAPE.waits));
  expect(shapeCount(TWO_PAIRS_SHAPE.shape)).toBe(4);
});

test('loose tiles are kept by how many tiles join them', () => {
  expect(LOOSE_TILES.map((kind) => joinsWith(kind, riichi).length)).toEqual([5, 4, 3, 1]);
  const count = (rank: number) => joinsWith(`${rank}p` as TileKind, riichi).length;
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(count)).toEqual([3, 4, 5, 5, 5, 5, 5, 4, 3]);
});

test('two pairs keep more useful tiles than one or three, for the stated reasons', () => {
  const details = PAIR_EXAMPLES.map((example) => {
    expect(tiles(example.hand)).toHaveLength(13);
    expect(distanceToReady(hand(example.hand), riichi)).toBe(1);
    return {
      pairs: example.pairs,
      useful: usefulKinds(hand(example.hand), riichi),
      count: usefulCount(hand(example.hand), riichi),
    };
  });
  expect(details.map(({ count }) => count)).toEqual([16, 20, 14]);
  expect(details[0]!.useful).toEqual(['5m', '8m', '2s', '5s']);
  expect(details[1]!.useful).toEqual(['5m', '8m', '9p', '2s', '3s', '5s']);
  expect(details[2]!.useful).toEqual(['6m', '9p', '2s', '3s', '5s']);
});

test('the Riichi example is closed, ready, and already has a yaku without riichi', () => {
  const held = tiles(DECLARE_EXAMPLE);
  expect(held).toHaveLength(13);
  expect(distanceToReady(hand(DECLARE_EXAMPLE), riichi)).toBe(0);
  const handWaits = waits(DECLARE_EXAMPLE);
  expect(handWaits).toEqual(['3s', '6s']);
  for (const wait of handWaits) {
    for (const seat of SEATS) {
      const silent = scoreHand(
        { concealed: [...held, wait] },
        wait,
        { selfDrawn: false, riichi: false, seat },
        riichi,
      )!;
      expect(silent.yaku.map(({ id }) => id)).toEqual(['tanyao', 'pinfu']);
      expect(silent.han).toBe(2);
      const declared = scoreHand(
        { concealed: [...held, wait] },
        wait,
        { selfDrawn: false, riichi: true, seat },
        riichi,
      )!;
      expect(declared.han).toBe(3);
    }
  }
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
  expect(usefulCount({ concealed, kans }, riichi)).toBe(8);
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

test('suji lines pair two-sided waits, and middle tiles need both outer tiles', () => {
  /** Every two-sided shape in `suit` that waits on `target`, with the other tile it waits on. */
  const twoSidedPartners = (target: TileKind): TileKind[] => {
    const suit = suitOf(target);
    const shapes = [2, 3, 4, 5, 6, 7].map((low) => `${low}${low + 1}${suit}`);
    return shapes.flatMap((shape) => {
      const both = shapeWaits(shape);
      return both.length === 2 && both.includes(target) ? both.filter((kind) => kind !== target) : [];
    });
  };
  for (const [low, mid, high] of SUJI_LINES) {
    expect(rankOf(mid) - rankOf(low)).toBe(3);
    expect(rankOf(high) - rankOf(mid)).toBe(3);
    expect(twoSidedPartners(low)).toEqual([mid]);
    expect(twoSidedPartners(high)).toEqual([mid]);
    expect(twoSidedPartners(mid)).toEqual([low, high]);
  }
  expect(tiles(THEIR_DISCARDS.tiles)).toContain(SUJI_TRAP_EXAMPLE.middle);
  expect(twoSidedPartners(SUJI_TRAP_EXAMPLE.middle)).toEqual([...SUJI_TRAP_EXAMPLE.outer]);
});

test('walls cover 2/8 and 3/7, blocking sequence waits while pair waits remain', () => {
  expect(FOUR_SEEN_EXAMPLES.map(({ seen }) => rankOf(seen))).toEqual([2, 8, 3, 7]);
  for (const { seen, safer } of FOUR_SEEN_EXAMPLES) {
    const suit = seen[1]!;
    const shapes = [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .flatMap((low) => [low + 1, low + 2].filter((high) => high <= 9).map((high) => `${low}${high}`))
      .filter((ranks) => !ranks.includes(seen[0]!));
    for (const tile of safer) {
      for (const ranks of shapes) expect(shapeWaits(`${ranks}${suit}`)).not.toContain(tile);
      expect(waits(`${GROUPS} 55z ${tile}${tile}`)).toContain(tile);
    }
  }
});

test('the hand to push is a ready mangan hand on a two-sided wait', () => {
  const held = tiles(PUSH_EXAMPLE);
  expect(held).toHaveLength(13);
  expect(distanceToReady(hand(PUSH_EXAMPLE), riichi)).toBe(0);
  const handWaits = waits(PUSH_EXAMPLE);
  expect(handWaits).toEqual(['1p', '4p']);
  expect(usefulCount(hand(PUSH_EXAMPLE), riichi)).toBe(8);
  for (const wait of handWaits) {
    for (const seat of SEATS) {
      const score = scoreHand(
        { concealed: [...held, wait] },
        wait,
        { selfDrawn: false, riichi: false, seat },
        riichi,
      )!;
      expect(score.yaku.map(({ id }) => id)).toEqual(['yakuhai-dragon', 'honitsu']);
      expect(score.han).toBe(4);
      expect(score.limit).toBe('mangan');
    }
  }
});

test('the hand to fold is far off and holds tiles from their discards', () => {
  expect(tiles(FOLD_EXAMPLE)).toHaveLength(13);
  expect(distanceToReady(hand(FOLD_EXAMPLE), riichi)).toBeGreaterThanOrEqual(3);
  const safe = tiles(THEIR_DISCARDS.tiles);
  expect(tiles(FOLD_EXAMPLE).filter((kind) => safe.includes(kind))).toEqual(['4p', '2s', '1z']);
});

test('their Riichi discard is one of those shown', () => {
  expect(THEIR_DISCARDS.riichi).toBeLessThan(tiles(THEIR_DISCARDS.tiles).length);
});
