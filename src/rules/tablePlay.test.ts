import { expect, test } from 'vitest';
import { parseTiles } from './notation';
import { DISCARD_ROW, DISCARDS_EXAMPLE, POINT_STICKS, readyExampleWaits, RIICHI_STICK } from './tablePlay';

test('the ready hand shown with Riichi waits on 6 and 9 of bamboo', () => {
  expect(readyExampleWaits()).toEqual(['6s', '9s']);
});

test('the discards shown go past one row, with the Riichi discard among them', () => {
  const tiles = parseTiles(DISCARDS_EXAMPLE.tiles);
  expect(tiles.length).toBeGreaterThan(DISCARD_ROW);
  expect(DISCARDS_EXAMPLE.riichi).toBeLessThan(tiles.length);
});

test('Riichi puts down one of the sticks of a set', () => {
  expect(POINT_STICKS).toContain(RIICHI_STICK);
});
