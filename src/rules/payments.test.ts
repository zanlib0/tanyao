import { expect, test } from 'vitest';
import { hanWin } from './payments';

test.each([
  [1, 900, 300],
  [2, 1500, 500],
  [3, 3000, 1000],
  [4, 6000, 2000],
  [6, 9000, 3000],
  [8, 12000, 4000],
  [11, 18000, 6000],
  [14, 24000, 8000],
])('%i han is worth %i: a third from each by Tsumo, all from the discarder by Ron', (han, worth, third) => {
  expect(hanWin(han)).toEqual({ worth, paid: { left: third, across: third, right: third }, total: worth });
  expect(hanWin(han, 'right')).toEqual({
    worth,
    paid: { left: 0, across: 0, right: worth },
    total: worth,
    discarder: 'right',
  });
});
