import { expect, test } from 'vitest';
import { basePoints, roundUp } from './fu';
import { fuChoices, type FuPoints } from './fuPoints';
import { fuWin, hanWin } from './payments';

test.each([
  [1, 300, 900],
  [2, 500, 1500],
  [3, 1000, 3000],
  [4, 2000, 6000],
  [6, 3000, 9000],
  [8, 4000, 12000],
  [11, 6000, 18000],
  [14, 8000, 24000],
])('%i han is a share of %i: one from each by Tsumo, three from the discarder by Ron', (han, share, total) => {
  expect(hanWin(han)).toEqual({
    share: { points: share, from: { left: 1, across: 1, right: 1 } },
    paid: { left: share, across: share, right: share },
    total,
  });
  expect(hanWin(han, 'right')).toEqual({
    share: { points: share, from: { left: 0, across: 0, right: 3 } },
    paid: { left: 0, across: 0, right: total },
    total,
    discarder: 'right',
  });
});

const EXAMPLE: FuPoints = { fu: 30, han: 3, seat: 'south', won: 'self-draw' };

test('in Riichi, by Tsumo, East pays two shares and the others one, and counters are kept apart', () => {
  const seats = { you: 'south', right: 'west', across: 'north', left: 'east' };
  const share = { points: 960, from: { left: 2, across: 1, right: 1 } };
  expect(fuWin(EXAMPLE, 0)).toEqual({ share, paid: { left: 2000, across: 1000, right: 1000 }, total: 4000, seats });
  expect(fuWin(EXAMPLE, 2)).toEqual({
    ...fuWin(EXAMPLE, 0),
    counters: { paid: { left: 200, across: 200, right: 200 }, total: 600 },
  });
});

test('in Riichi, by Ron, the discarder pays four shares, counters too', () => {
  expect(fuWin({ ...EXAMPLE, won: 'ron' }, 2)).toMatchObject({
    share: { points: 960, from: { left: 0, across: 4, right: 0 } },
    discarder: 'across',
    paid: { left: 0, across: 3900, right: 0 },
    total: 3900,
    counters: { paid: { left: 0, across: 600, right: 0 }, total: 600 },
  });
});

test('in Riichi, when East wins, each of the three pays two shares, or the discarder six', () => {
  const seats = { you: 'east', right: 'south', across: 'west', left: 'north' };
  const east = { ...EXAMPLE, seat: 'east' } as const;
  expect(fuWin(east, 0)).toEqual({
    share: { points: 960, from: { left: 2, across: 2, right: 2 } },
    paid: { left: 2000, across: 2000, right: 2000 },
    total: 6000,
    seats,
  });
  expect(fuWin({ ...east, won: 'ron' }, 0)).toMatchObject({
    share: { from: { left: 0, across: 6, right: 0 } },
    paid: { left: 0, across: 5800, right: 0 },
  });
});

// What the guide says in words, beside the picture.
test('every payment that can be picked is its shares, rounded up', () => {
  for (const han of [1, 2, 3, 4, 5, 6, 8, 11, 13]) {
    for (const won of ['self-draw', 'ron'] as const) {
      for (const fu of han < 5 ? fuChoices({ han, won }) : [30]) {
        for (const seat of ['south', 'east'] as const) {
          const { share, paid } = fuWin({ fu, han, seat, won }, 0);
          const id = `${fu}/${han} ${won} ${seat}`;
          expect(share.points, id).toBe(basePoints(fu, han, 0).points);
          for (const place of ['left', 'across', 'right'] as const) {
            expect(paid[place], id).toBe(roundUp(share.from[place] * share.points));
          }
          const shares = share.from.left + share.from.across + share.from.right;
          expect(shares, id).toBe(seat === 'east' ? 6 : 4);
        }
      }
    }
  }
});
