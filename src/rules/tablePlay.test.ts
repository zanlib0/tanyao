import { expect, test } from 'vitest';
import { isComplete } from './analysis';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { openHan, scoreHand, YAKU_RULES } from './scoring';
import { CALL_EXAMPLES, CALLED_AT, drawPayments, OPEN_HAND_EXAMPLES, DISCARD_ROW, DISCARDS_EXAMPLE, POINT_STICKS, readyExampleWaits, RIICHI_STICK } from './tablePlay';
import { usefulKinds } from './distance';
import { act, kanOptions, startRound } from './round';
import { fixedDeal } from './wall';
import { CLOSED_KAN_EXAMPLE, FURITEN_EXAMPLE } from './tablePlay';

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
