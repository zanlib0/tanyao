import { expect, test } from 'vitest';
import { isComplete } from './analysis';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { basePoints, paymentFor, ronPaymentFor } from './fu';
import { openHan, scoreHand, YAKU_RULES } from './scoring';
import {
  afterHand,
  COUNTERS_EXAMPLE,
  DEALER_EXAMPLE,
  windAfterPass,
  withCounters,
  wrongWinPayment,
} from './tablePlay';
import { CALL_EXAMPLES, CALLED_AT, drawPayments, OPEN_HAND_EXAMPLES, DISCARD_ROW, DISCARDS_EXAMPLE, POINT_STICKS, readyExampleWaits, RIICHI_STICK } from './tablePlay';
import { calledAt, KAN_KIND_EXAMPLES, RIICHI_KAN_EXAMPLES, ROB_KAN_EXAMPLE } from './tablePlay';
import { usefulKinds } from './distance';
import { act, kanOptions, startRound } from './round';
import { fixedDeal } from './wall';
import { CLOSED_KAN_EXAMPLE, FURITEN_EXAMPLE } from './tablePlay';
import { COPIES_PER_KIND } from './tiles';
import {
  breakWall,
  DEAD_WALL_STACKS,
  dealOrder,
  PINFU_EXAMPLE,
  rollsFor,
  SEATS,
  SIDE_STACKS,
  STACK_TILES,
  WIND_TRIPLET_EXAMPLES,
  windHan,
} from './tablePlay';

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

test('a called tile lies first, in the middle or last, for left, across and right', () => {
  expect(CALLED_AT).toEqual({ left: 0, across: 1, right: 2 });
});

test('the calls shown make a triplet and a sequence', () => {
  const { pon, chii } = CALL_EXAMPLES;
  expect(parseTiles(pon.own)).toEqual([pon.called, pon.called]);
  expect([chii.called, ...parseTiles(chii.own)].sort()).toEqual(['2s', '3s', '4s']);
});

/** The yaku an open hand keeps, taking the best it could do with any winning tile. */
function openYaku(called: string) {
  const junior = getLevel('junior');
  const concealed = parseTiles(`${OPEN_HAND_EXAMPLES.concealed}${called}`.replaceAll(' ', ''));
  expect(isComplete({ concealed }, junior)).toBe(true);
  // Without Riichi or a self-draw, both of which an open hand gives up or leaves no yaku to.
  const found = parseTiles(OPEN_HAND_EXAMPLES.concealed.replaceAll(' ', '')).flatMap(
    (winningTile) => scoreHand({ concealed }, winningTile, { selfDrawn: false, riichi: false }, junior)!.yaku,
  );
  return [...new Set(found.filter(({ id }) => openHan(YAKU_RULES[id]!) !== null).map(({ id }) => id))];
}

test('of the two open hands shown, one has no yaku and one has All Simples', () => {
  expect(openYaku(OPEN_HAND_EXAMPLES.none)).toEqual([]);
  expect(openYaku(OPEN_HAND_EXAMPLES.simple)).toEqual(['tanyao']);
});

test.each([
  [0, 0, 0],
  [1, 3000, 1000],
  [2, 1500, 1500],
  [3, 1000, 3000],
  [4, 0, 0],
])('a draw with %i ready: each gets %i and each other pays %i', (ready, gets, pays) => {
  expect(drawPayments(ready)).toEqual({ gets, pays });
});

/** The round after a move, which must be accepted. */
function after(state: ReturnType<typeof startRound>, action: Parameters<typeof act>[1]) {
  const result = act(state, action);
  if (!result.ok) throw new Error(result.refusal.message);
  return result.state;
}

test('the furiten hand shown waits on two tiles, and is refused a Ron on the one not discarded', () => {
  const level = getLevel('family');
  const hand = FURITEN_EXAMPLE.hand.replaceAll(' ', '');
  expect(usefulKinds({ concealed: parseTiles(hand) }, level)).toEqual(['5s', '8s']);
  expect(parseTiles(FURITEN_EXAMPLE.discards)).toContain('5s');
  expect(FURITEN_EXAMPLE.thrown).toBe('8s');

  // The wait is drawn and thrown back, and then the other lands.
  const deal = fixedDeal(level, { hand, draws: '5s9p', opponents: `${FURITEN_EXAMPLE.thrown}1p1p` });
  let state = after(startRound(level, deal), { type: 'draw' });
  state = after(state, { type: 'discard', tileId: state.drawn!.id });
  state = after(state, { type: 'draw' });
  const result = act(state, { type: 'win' });
  expect(result.ok === false && result.refusal.reason).toMatchObject({ code: 'ron-furiten', kind: '5s' });
});

test('the hand shown before a closed Kan can declare it, and only it', () => {
  const level = getLevel('family');
  const tiles = parseTiles(CLOSED_KAN_EXAMPLE.before.replaceAll(' ', ''));
  expect(tiles).toHaveLength(level.handSize + 1);
  const deal = fixedDeal(level, { hand: tiles.slice(0, -1), draws: tiles.slice(-1) });
  const state = after(startRound(level, deal), { type: 'draw' });
  expect(kanOptions(state)).toEqual(['7z']);
});

test('the four sides of the wall hold the Riichi set exactly', () => {
  expect(SEATS.length * SIDE_STACKS * STACK_TILES).toBe(getLevel('riichi').kinds.length * COPIES_PER_KIND);
});

test('the seats run East, South, West, North, and dice count them from East as 1', () => {
  expect(SEATS).toEqual(['east', 'south', 'west', 'north']);
  expect(SEATS.map(rollsFor)).toEqual([
    [5, 9],
    [2, 6, 10],
    [3, 7, 11],
    [4, 8, 12],
  ]);
});

test('a roll of 10 breaks South’s side, with the dead wall the 7 stacks before the break', () => {
  const { side, dealFrom, dead } = breakWall(10);
  expect(side).toBe('south');
  expect(dealFrom).toEqual({ side: 'south', fromRight: 11 });
  expect(dead).toEqual([10, 9, 8, 7, 6, 5, 4].map((fromRight) => ({ side: 'south', fromRight })));
});

test('a dead wall that runs out of side goes on round the corner, to the player on the right', () => {
  // 5 is East's own side: clockwise arrives there from South's, on East's right.
  const { dead } = breakWall(5);
  expect(dead).toHaveLength(DEAD_WALL_STACKS);
  expect(dead.slice(4)).toEqual([
    { side: 'east', fromRight: 1 },
    { side: 'south', fromRight: 17 },
    { side: 'south', fromRight: 16 },
  ]);
});

test('the deal leaves East 14 tiles and the others 13', () => {
  const order = dealOrder();
  const level = getLevel('riichi');
  expect(SEATS.map((seat) => order.filter((one) => one === seat).length)).toEqual([
    level.handSize + 1,
    level.handSize,
    level.handSize,
    level.handSize,
  ]);
  expect(order.slice(48)).toEqual(['east', 'south', 'west', 'north', 'east']);
});

test('the wind triplets shown are worth what the scorer gives them', () => {
  const level = getLevel('riichi');
  for (const { seat, winds } of WIND_TRIPLET_EXAMPLES) {
    for (const wind of winds) {
      const concealed = parseTiles(`${wind}${wind}${wind}234m456p789s55m`);
      const yaku = scoreHand({ concealed }, '2m', { selfDrawn: false, riichi: false, seat }, level)!.yaku;
      expect(yaku.reduce((sum, one) => sum + one.han, 0)).toBe(windHan(wind, seat));
    }
  }
  expect(WIND_TRIPLET_EXAMPLES.flatMap(({ seat, winds }) => winds.map((wind) => windHan(wind, seat)))).toEqual([
    1, 1, 0, 2,
  ]);
});

test('the ready hand shown with Pinfu has it on both its waits, by Ron and self-draw', () => {
  const level = getLevel('riichi');
  const hand = parseTiles(PINFU_EXAMPLE.replaceAll(' ', ''));
  const waits = usefulKinds({ concealed: hand }, level);
  expect(waits).toEqual(['5s', '8s']);
  for (const winningTile of waits) {
    for (const selfDrawn of [true, false]) {
      const context = { selfDrawn, riichi: false, seat: 'south' as const };
      const score = scoreHand({ concealed: [...hand, winningTile] }, winningTile, context, level)!;
      expect(score.yaku.map(({ id }) => id)).toContain('pinfu');
    }
  }
});

test('a sideways tile says who it came from, in a group of three or of four', () => {
  expect((['left', 'across', 'right'] as const).map((from) => calledAt(from, 3))).toEqual([0, 1, 2]);
  expect((['left', 'across', 'right'] as const).map((from) => calledAt(from, 4))).toEqual([0, 1, 3]);
});

test('the Kan examples are three kinds of four, and hold no tile more than four times', () => {
  const { closed, open, added } = KAN_KIND_EXAMPLES;
  expect(new Set(parseTiles(closed)).size).toBe(1);
  expect(parseTiles(closed)).toHaveLength(4);
  for (const { called, own } of [open, added]) expect(new Set([called, ...parseTiles(own)]).size).toBe(1);
  expect(parseTiles(open.own)).toHaveLength(3);
  expect(parseTiles(added.own)).toHaveLength(2);
  expect(added.fourth).toBe(added.called);
});

const readyWaits = (notation: string) =>
  usefulKinds({ concealed: parseTiles(notation.replaceAll(' ', '')) }, getLevel('riichi'));

test('the robbed Kan completes a hand with no other yaku', () => {
  const { hand, added, group } = ROB_KAN_EXAMPLE;
  expect(readyWaits(hand)).toContain(added);
  expect([group.called, ...parseTiles(group.own)]).toEqual([added, added, added]);
  const concealed = parseTiles(hand.replaceAll(' ', ''));
  expect(concealed).not.toContain(added);
  // A Ron without Riichi has nothing else: robbing the Kan is what lets it win.
  for (const winning of readyWaits(hand)) {
    const context = { selfDrawn: false, riichi: false, seat: 'south' } as const;
    const score = scoreHand({ concealed: [...concealed, winning] }, winning, context, getLevel('riichi'));
    expect(score!.yaku).toEqual([]);
  }
});

test('after Riichi, one example Kan keeps the waits and the other changes them', () => {
  const level = getLevel('riichi');
  for (const [{ hand, drawn }, keeps] of [
    [RIICHI_KAN_EXAMPLES.allowed, true],
    [RIICHI_KAN_EXAMPLES.refused, false],
  ] as const) {
    const held = parseTiles(hand.replaceAll(' ', ''));
    expect(held).toHaveLength(level.handSize);
    expect(held.filter((kind) => kind === drawn)).toHaveLength(3);
    const before = usefulKinds({ concealed: held }, level);
    const after = usefulKinds({ concealed: held.filter((kind) => kind !== drawn), kans: [drawn] }, level);
    expect(before.length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(0);
    expect(after.join() === before.join()).toBe(keeps);
  }
});

const example = basePoints(DEALER_EXAMPLE.fu, DEALER_EXAMPLE.han, 0).points;

test('the example hand pays East more, and takes more from East', () => {
  expect(paymentFor(example, 'south')).toEqual({ fromEast: 2000, each: 1000, total: 4000 });
  expect(paymentFor(example, 'east')).toEqual({ each: 2000, total: 6000 });
  expect(ronPaymentFor(example, 'south').total).toBe(3900);
  expect(ronPaymentFor(example, 'east').total).toBe(5800);
});

test('counters add 300 each, all from the discarder or shared by the other three', () => {
  expect(withCounters(ronPaymentFor(example, 'south'), COUNTERS_EXAMPLE)).toEqual({
    each: 0,
    fromDiscarder: 4500,
    total: 4500,
  });
  expect(withCounters(paymentFor(example, 'south'), COUNTERS_EXAMPLE)).toEqual({
    fromEast: 2200,
    each: 1200,
    total: 4600,
  });
  expect(withCounters(paymentFor(example, 'east'), COUNTERS_EXAMPLE)).toEqual({ each: 2200, total: 6600 });
});

test.each([
  ['East wins', afterHand(['east']), true, 'add'],
  ['another wins', afterHand(['west']), false, 'clear'],
  ['East and another win', afterHand(['south', 'east']), true, 'add'],
  ['a draw, East ready', afterHand([], true), true, 'add'],
  ['a draw, East not ready', afterHand([], false), false, 'add'],
] as const)('after %s', (_, result, eastStays, counters) => {
  expect(result).toEqual({ eastStays, counters });
});

test('when the deal passes every seat wind moves', () => {
  expect(SEATS.map(windAfterPass)).toEqual(['north', 'east', 'south', 'west']);
});

test('a wrong win pays the others a mangan', () => {
  expect(wrongWinPayment('south')).toEqual({ fromEast: 4000, each: 2000, total: 8000 });
  expect(wrongWinPayment('east')).toEqual({ each: 4000, total: 12000 });
});
