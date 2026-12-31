import { expect, test } from 'vitest';
import { HAN_EXAMPLE, HAN_SCAN, hanExample } from './hanGuide';
import { formatTiles } from './notation';

test('every scan section has unique id and non-empty items', () => {
  expect(new Set(HAN_SCAN.map(({ id }) => id)).size).toBe(HAN_SCAN.length);
  for (const section of HAN_SCAN) {
    expect(section.title.trim().length).toBeGreaterThan(0);
    expect(section.items.length).toBeGreaterThan(0);
    for (const item of section.items) {
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.han.trim().length).toBeGreaterThan(0);
    }
  }
});

test('the worked han example hits every place in the scan and reaches mangan', () => {
  const { winningTile, groups, score, dora, steps } = hanExample();

  expect(HAN_EXAMPLE.doraIndicator).toBe('2p');
  expect(dora).toBe('3p');
  expect(groups.map((group) => formatTiles(group.map(({ kind }) => kind)))).toEqual([
    '234m',
    '567m',
    '345p',
    '678s',
    '88p',
  ]);
  expect(groups[3]).toContain(winningTile);
  expect(score.yaku.map(({ name, han }) => [name, han])).toEqual([
    ['Fully Concealed Hand', 1],
    ['Riichi', 1],
    ['All Simples', 1],
    ['Pinfu', 1],
  ]);
  expect([score.dora, score.uradora, score.han]).toEqual([1, 0, 5]);
  expect([score.limit, score.share]).toEqual(['mangan', 2000]);
  expect(steps.map(({ place, han }) => [place, han])).toEqual([
    ['won', 2],
    ['tiles', 1],
    ['shape', 1],
    ['dora', 1],
  ]);
  expect(steps.reduce((sum, step) => sum + step.han, 0)).toBe(score.han);
});
