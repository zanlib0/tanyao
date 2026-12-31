import { describe, expect, test } from 'vitest';
import { getLevel } from './levels';
import { opponentName, tileName } from './names';
import { formatTiles, parseTiles } from './notation';
import {
  ALL_KINDS,
  doraFromIndicator,
  doraOrder,
  isDragon,
  isTerminal,
  isTerminalOrHonour,
  isWind,
  opponentSeats,
  sortKinds,
  sortTiles,
  type TileKind,
} from './tiles';

test('there are 34 different kinds, each with a unique non-empty name', () => {
  expect(ALL_KINDS).toHaveLength(34);
  expect(new Set(ALL_KINDS).size).toBe(34);
  const names = ALL_KINDS.map(tileName);
  for (const name of names) expect(name.trim().length).toBeGreaterThan(0);
  expect(new Set(names).size).toBe(34);
});

test('opponents are named by position without winds, otherwise by seat', () => {
  const names = (level: 'family' | 'riichi') =>
    opponentSeats('east').map((seat) => opponentName(getLevel(level), 'east', seat).name);
  const family = names('family');
  const riichi = names('riichi');
  expect(new Set(family).size).toBe(3);
  expect(new Set(riichi).size).toBe(3);
  expect(family).not.toEqual(riichi);
});

describe('notation', () => {
  test('reads suits and honours in the order written', () => {
    expect(parseTiles('345p666s789s99p')).toEqual(
      ['3p', '4p', '5p', '6s', '6s', '6s', '7s', '8s', '9s', '9p', '9p'],
    );
    expect(parseTiles('1234567z 1m')).toEqual(['1z', '2z', '3z', '4z', '5z', '6z', '7z', '1m']);
    expect(parseTiles('')).toEqual([]);
  });

  test.each(['8z', '0m', '123', 'm', '12x', '1m2'])('rejects "%s"', (text) => {
    expect(() => parseTiles(text)).toThrow();
  });

  test('writes what it reads', () => {
    for (const text of ['345p666789s99p', '19m19p19s1234567z', '']) {
      expect(formatTiles(parseTiles(text))).toBe(text);
    }
  });
});

describe('order', () => {
  test('characters, dots, bamboo, winds, dragons', () => {
    expect(formatTiles(sortKinds(parseTiles('7z1z9s5z1s4z9p1p9m1m')))).toBe('19m19p19s1457z');
  });

  test('copies of a kind are ordered by id', () => {
    const tiles = [
      { id: 2, kind: '1p' as TileKind },
      { id: 9, kind: '1m' as TileKind },
      { id: 1, kind: '1p' as TileKind },
    ];
    expect(sortTiles(tiles).map((tile) => tile.id)).toEqual([9, 1, 2]);
  });
});

test('terminals, winds and dragons', () => {
  expect(ALL_KINDS.filter(isTerminal)).toEqual(parseTiles('19m19p19s'));
  expect(ALL_KINDS.filter(isWind)).toEqual(parseTiles('1234z'));
  expect(ALL_KINDS.filter(isDragon)).toEqual(parseTiles('567z'));
  expect(ALL_KINDS.filter(isTerminalOrHonour)).toHaveLength(13);
});

describe('dora', () => {
  test('an order goes round once from the tile it is given', () => {
    expect(doraOrder('1p')).toEqual(parseTiles('123456789p'));
    expect(doraOrder('6z')).toEqual(parseTiles('675z'));
    expect(doraOrder('1z')).toEqual(parseTiles('1234z'));
  });

  test.each(['m', 'p', 's'])('suit %s counts up and wraps 9 to 1', (suit) => {
    const run = parseTiles(`123456789${suit}`);
    expect(run.map(doraFromIndicator)).toEqual(parseTiles(`234567891${suit}`));
  });

  test('winds go East, South, West, North, East', () => {
    expect(parseTiles('1234z').map(doraFromIndicator)).toEqual(parseTiles('2341z'));
  });

  test('dragons go Green, Red, White, Green', () => {
    const [green, red, white] = parseTiles('675z') as [TileKind, TileKind, TileKind];
    expect(doraFromIndicator(green)).toBe(red);
    expect(doraFromIndicator(red)).toBe(white);
    expect(doraFromIndicator(white)).toBe(green);
  });
});
