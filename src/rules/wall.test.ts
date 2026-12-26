import { describe, expect, test } from 'vitest';
import { getLevel, LEVELS, type LevelId } from './levels';
import { formatTiles } from './notation';
import { createRandom, shuffle } from './random';
import { dealRound, fixedDeal, type Deal } from './wall';

const allTiles = (deal: Deal) => [
  ...deal.hand,
  ...deal.live,
  ...deal.replacements,
  ...deal.doraIndicators,
  ...deal.uraIndicators,
];

const kinds = (tiles: Deal['hand']) => formatTiles(tiles.map((tile) => tile.kind));

test.each([
  ['baby', 108],
  ['junior', 120],
  ['family', 120],
  ['riichi', 136],
] as const)('a %s deal holds all %i tiles, four of each kind', (id, count) => {
  const level = getLevel(id);
  const tiles = allTiles(dealRound(level, 7));
  expect(tiles).toHaveLength(count);
  expect(new Set(tiles.map((tile) => tile.id)).size).toBe(count);
  for (const kind of level.kinds) {
    expect(tiles.filter((tile) => tile.kind === kind)).toHaveLength(4);
  }
});

describe('seeds', () => {
  test.each(LEVELS.map((level) => level.id))('%s: the same seed deals the same round', (id: LevelId) => {
    const level = getLevel(id);
    expect(dealRound(level, 123)).toEqual(dealRound(level, 123));
    expect(dealRound(level, 123).live).not.toEqual(dealRound(level, 124).live);
  });

  test('a seed keeps meaning the same round from one release to the next', () => {
    const deal = dealRound(getLevel('baby'), 123);
    expect(kinds(deal.hand)).toMatchInlineSnapshot(`"97m92s6m3p13m46p"`);
    expect(kinds(deal.live.slice(0, 5))).toMatchInlineSnapshot(`"7p4m1p8m8p"`);
  });

  test('levels with a random seat use all four', () => {
    const level = getLevel('riichi');
    const seats = new Set(Array.from({ length: 50 }, (_, seed) => dealRound(level, seed).seat));
    expect(seats).toEqual(new Set(['east', 'south', 'west', 'north']));
    expect(dealRound(getLevel('family'), 5).seat).toBe('east');
  });

  test('shuffle leaves its input alone', () => {
    const items = [1, 2, 3, 4, 5];
    expect(shuffle(items, createRandom(1)).sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('fixed deals', () => {
  test('put the named tiles where asked and fill the rest', () => {
    const deal = fixedDeal(getLevel('riichi'), {
      seat: 'west',
      hand: '123456789m11p23s',
      draws: '4s1111z',
      opponents: '789s2z',
      replacements: '9p',
      doraIndicators: '1p',
      uraIndicators: '7z',
    });
    expect(deal.seat).toBe('west');
    expect(kinds(deal.hand)).toBe('123456789m11p23s');
    // Each draw is followed by a discard from each opponent.
    expect(kinds(deal.live.filter((_, at) => at % 4 === 0).slice(0, 5))).toBe('4s1111z');
    expect(kinds(deal.live.filter((_, at) => at % 4 !== 0).slice(0, 4))).toBe('789s2z');
    expect(deal.replacements[0]?.kind).toBe('9p');
    expect(deal.doraIndicators[0]?.kind).toBe('1p');
    expect(deal.uraIndicators[0]?.kind).toBe('7z');
    expect([deal.replacements.length, deal.doraIndicators.length, deal.uraIndicators.length]).toEqual([4, 5, 5]);
    expect(new Set(allTiles(deal).map((tile) => tile.id)).size).toBe(136);
  });

  test('need only a hand', () => {
    const deal = fixedDeal(getLevel('baby'), { hand: '345p666s78s99p' });
    expect(allTiles(deal)).toHaveLength(108);
    expect(deal.seat).toBe('east');
  });

  test.each([
    ['a short hand', 'baby', { hand: '123m' }],
    ['a long hand', 'baby', { hand: '123456789m11p' }],
    ['five of a kind', 'baby', { hand: '1111m234567p', draws: '1m' }],
    ['a tile the level lacks', 'baby', { hand: '123456789m7z' }],
    ['dora where there is none', 'baby', { hand: '123456789m1p', doraIndicators: '1s' }],
    ['opponents where there are none', 'baby', { hand: '123456789m1p', opponents: '1s' }],
    ['a seat the level lacks', 'baby', { hand: '123456789m1p', seat: 'south' }],
  ] as const)('refuse %s', (_, id, fixed) => {
    expect(() => fixedDeal(getLevel(id), fixed)).toThrow();
  });
});
