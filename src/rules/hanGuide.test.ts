import { expect, test } from 'vitest';
import { HAN_EXAMPLE, HAN_SCAN, hanExample } from './hanGuide';
import { formatTiles } from './notation';

test('the scan checklist covers the four places in order with han and open-hand notes', () => {
  expect(HAN_SCAN.map(({ id, title }) => [id, title])).toEqual([
    ['won', 'How you won'],
    ['tiles', 'Your tiles'],
    ['shape', 'Your shape'],
    ['dora', 'Dora'],
  ]);

  expect(
    HAN_SCAN.map(({ items }) => items.map(({ name, han, openNote }) => [name, han, openNote ?? ''])),
  ).toEqual([
    [
      ['Riichi', '1 han', 'closed only'],
      ['Double Riichi', '2 han', 'closed only'],
      ['Ippatsu', '1 han', 'closed only'],
      ['Fully Concealed Hand', '1 han', 'closed only'],
      ['Timing yaku', '1 han', ''],
      ['After a Kan', '1 han', ''],
      ['Robbing a Kan', '1 han', ''],
    ],
    [
      ['All Simples', '1 han', ''],
      ['Valued triplet', '1 han each', ''],
      ['Half Flush', '3 han', '2 open'],
      ['Full Flush', '6 han', '5 open'],
      ['Half Outside Hand', '2 han', '1 open'],
      ['Fully Outside Hand', '3 han', '2 open'],
    ],
    [
      ['Pinfu', '1 han', 'closed only'],
      ['Seven Pairs', '2 han', 'closed only'],
      ['Pure Double Sequence', '1 han', 'closed only'],
      ['Mixed Triple Sequence', '2 han', '1 open'],
      ['Pure Straight', '2 han', '1 open'],
      ['All Triplets', '2 han', ''],
    ],
    [
      ['Dora', '1 han each', ''],
      ['Uradora', '1 han each', ''],
      ['Red fives', '1 han each', ''],
    ],
  ]);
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
