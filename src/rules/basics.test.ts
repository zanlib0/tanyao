import { expect, test } from 'vitest';
import { isComplete } from './analysis';
import { COMPLETE_HAND, BASIC_GROUPS, SUITS, TURN, type NamedTiles } from './basics';
import { distanceToReady } from './distance';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { rankOf, sortKinds, suitOf, SUITED_KINDS } from './tiles';

const baby = getLevel('baby');

test('the suits are all the tiles in Baby', () => {
  expect(SUITS.flatMap(({ tiles }) => parseTiles(tiles))).toEqual(SUITED_KINDS);
  expect(baby.kinds).toEqual(SUITED_KINDS);
});

test.each([...BASIC_GROUPS, ...COMPLETE_HAND])('$tiles is a $name', ({ name, tiles }: NamedTiles) => {
  const kinds = parseTiles(tiles);
  const ranks = kinds.map(rankOf);
  expect(new Set(kinds.map(suitOf)).size).toBe(1);
  expect(ranks.map((rank) => rank - ranks[0]!)).toEqual(
    { Sequence: [0, 1, 2], Triplet: [0, 0, 0], Pair: [0, 0] }[name],
  );
});

test('the complete hand wins in Baby', () => {
  const concealed = COMPLETE_HAND.flatMap(({ tiles }) => parseTiles(tiles));
  expect(isComplete({ concealed }, baby)).toBe(true);
});

test('the turn draws one tile, discards one and leaves the hand ready', () => {
  const before = parseTiles(TURN.before);
  const after = parseTiles(TURN.after);
  expect(before).toHaveLength(baby.handSize);
  expect(sortKinds([...before, TURN.drawn])).toEqual(sortKinds([...after, TURN.discarded]));
  expect(distanceToReady({ concealed: after }, baby)).toBe(0);
});
