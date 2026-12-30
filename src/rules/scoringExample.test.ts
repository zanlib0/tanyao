import { expect, test } from 'vitest';
import { formatTiles } from './notation';
import { SCORING_EXAMPLE, scoringExample } from './scoringExample';

const { winningTile, groups, score, paid, steps, byRon } = scoringExample();

test('the example is a South hand won by self-draw, with the winning tile in its sequence', () => {
  expect(SCORING_EXAMPLE.seat).toBe('south');
  expect(groups.map((group) => formatTiles(group.map(({ kind }) => kind)))).toEqual([
    '234m',
    '567p',
    '456s',
    '777z',
    '22z',
  ]);
  expect(groups[2]).toContain(winningTile);
});

test('its yaku and han', () => {
  expect(score.yaku.map(({ name, han }) => [name, han])).toEqual([
    ['Fully Concealed Hand', 1],
    ['Dragon Triplet', 1],
  ]);
  expect([score.han, score.dora, score.uradora]).toEqual([2, 0, 0]);
});

test('its fu, item by item, rounded up', () => {
  expect(score.fu!.lines.map(({ reason, fu }) => [reason, fu])).toEqual([
    ['Base', 20],
    ['Self-draw', 2],
    ['Concealed triplet of Red dragons', 8],
    ['Seat wind pair', 2],
    ['Closed wait', 2],
  ]);
  expect([score.fu!.sum, score.fu!.total]).toEqual([34, 40]);
});

test('its fu and han make one share, then what each player pays', () => {
  // 40 x 2^4 = 640.
  expect([score.share, score.limit]).toEqual([640, null]);
  expect(steps.map(({ name, lines }) => [name, ...lines])).toEqual([
    ['Start with the fu', '40'],
    ['Double twice for free', '80, 160'],
    ['Double once per han', '320, 640. This is one share'],
    ['Collect the shares', 'East pays 2 shares: 1,280', 'Others pay 1 share each: 640'],
    ['Round up to the next 100', 'East pays 1,300', 'Others pay 700 each'],
  ]);
  expect(byRon).toBe('4 shares: 2,560, rounded up to 2,600');
  // East 1280 and the others 640, each rounded up.
  expect(score.payment).toEqual({ fromEast: 1300, each: 700, total: 2700 });
  expect(paid.seats).toEqual({ you: 'south', right: 'west', across: 'north', left: 'east' });
  expect(paid.paid).toEqual({ right: 700, across: 700, left: 1300 });
  expect([paid.share.from, paid.total]).toEqual([{ right: 1, across: 1, left: 2 }, 2700]);
});
