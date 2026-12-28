import { expect, test } from 'vitest';
import { roundUp } from './fu';
import { fuChoices, type FuPoints } from './fuPoints';
import { fuWin, hanWin } from './payments';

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

const EXAMPLE: FuPoints = { fu: 30, han: 3, seat: 'south', won: 'self-draw' };

test('in Riichi, by Tsumo, East pays more, and counters are kept apart', () => {
  const seats = { you: 'south', right: 'west', across: 'north', left: 'east' };
  expect(fuWin(EXAMPLE, 0)).toEqual({ worth: 3900, paid: { left: 2000, across: 1000, right: 1000 }, total: 4000, seats });
  expect(fuWin(EXAMPLE, 2)).toEqual({
    ...fuWin(EXAMPLE, 0),
    counters: { paid: { left: 200, across: 200, right: 200 }, total: 600 },
  });
});

test('in Riichi, by Ron, the discarder pays it all, counters too', () => {
  expect(fuWin({ ...EXAMPLE, won: 'ron' }, 2)).toMatchObject({
    worth: 3900,
    discarder: 'across',
    paid: { left: 0, across: 3900, right: 0 },
    total: 3900,
    counters: { paid: { left: 0, across: 600, right: 0 }, total: 600 },
  });
});

test('in Riichi, East is paid more, and the others pay alike', () => {
  const seats = { you: 'east', right: 'south', across: 'west', left: 'north' };
  const east = { ...EXAMPLE, seat: 'east' } as const;
  expect(fuWin(east, 0)).toEqual({ worth: 5800, paid: { left: 2000, across: 2000, right: 2000 }, total: 6000, seats });
  expect(fuWin({ ...east, won: 'ron' }, 0)).toMatchObject({ worth: 5800, paid: { left: 0, across: 5800, right: 0 } });
});

// What the guide says in words, beside the picture.
test('every payment that can be picked is the share of the worth that the guide gives', () => {
  for (const han of [1, 2, 3, 4, 5, 6, 8, 11, 13]) {
    for (const won of ['self-draw', 'ron'] as const) {
      for (const fu of han < 5 ? fuChoices({ han, won }) : [30]) {
        const [south, east] = (['south', 'east'] as const).map((seat) => fuWin({ fu, han, seat, won }, 0));
        const id = `${fu}/${han} ${won}`;
        const { worth } = south!;
        const third = roundUp(east!.worth / 3);
        if (won === 'ron') {
          for (const win of [south!, east!]) expect(win.paid, id).toEqual({ left: 0, across: win.worth, right: 0 });
        } else {
          expect(south!.paid, id).toEqual({ left: roundUp(worth / 2), across: roundUp(worth / 4), right: roundUp(worth / 4) });
          expect(east!.paid, id).toEqual({ left: third, across: third, right: third });
        }
        expect(east!.worth / worth, id).toBeGreaterThan(1.4);
        expect(east!.worth / worth, id).toBeLessThan(1.6);
      }
    }
  }
});
