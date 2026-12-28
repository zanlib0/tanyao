import { expect, test } from 'vitest';
import { discardedWait, furitenExampleTiles, furitenExampleWins } from './furiten';
import { getLevel } from './levels';
import { act, startRound, type Action } from './round';
import { parseTiles } from './notation';
import { FURITEN_EXAMPLE } from './tablePlay';
import type { TileKind } from './tiles';
import { fixedDeal } from './wall';

const level = getLevel('family');
const { discards, others } = furitenExampleTiles();
const kinds = [...discards, ...others].map(({ kind }) => kind);

test('a discarded wait is found among other discards, whichever wait it is', () => {
  expect(discardedWait(['5s', '8s'], ['9m', '8s', '1p'])).toBe('8s');
  expect(discardedWait(['5s', '8s'], ['9m', '1p'])).toBeUndefined();
  expect(discardedWait(['5s', '8s'], [])).toBeUndefined();
});

test('the hand opens in furiten: one wait discarded, and the other blocked by it', () => {
  expect(furitenExampleWins(discards.map(({ kind }) => kind))).toEqual([
    { wait: '5s', tsumo: true, ron: false, discarded: '5s' },
    { wait: '8s', tsumo: true, ron: false, discarded: '5s' },
  ]);
  expect(others.map(({ kind }) => kind)).toContain('8s');
});

/** Plays the hand in a real round, discarding each tile as it is drawn, then tries to win. */
function win(thrown: readonly TileKind[], drawn: TileKind, landed: TileKind) {
  // Harmless tiles land after every discard but the last.
  const harmless = '111122223333444'.slice(0, 3 * (thrown.length - 1));
  const opponents = [...(harmless ? parseTiles(`${harmless}s`) : []), landed, ...parseTiles('6z6z')];
  const hand = FURITEN_EXAMPLE.hand.replaceAll(' ', '');
  const deal = fixedDeal(level, { hand, draws: [...thrown, drawn], opponents });
  let state = startRound(level, deal);
  const play = (action: Action) => {
    const result = act(state, action);
    if (!result.ok) throw new Error(result.refusal.message);
    state = result.state;
  };
  for (let turn = 0; turn < thrown.length; turn++) {
    play({ type: 'draw' });
    play({ type: 'discard', tileId: state.drawn!.id });
  }
  play({ type: 'draw' });
  return act(state, { type: 'win' });
}

test('whatever is discarded, each wait can be won just as in a round', () => {
  // Every choice of the tiles but none at all, as nothing lands before a first discard.
  for (let chosen = 1; chosen < 2 ** kinds.length; chosen++) {
    const thrown = kinds.filter((_, at) => chosen & (1 << at));
    for (const { wait, tsumo, ron, discarded } of furitenExampleWins(thrown)) {
      const byRon = win(thrown, '6z', wait);
      expect(byRon.ok, `Ron on ${wait} after ${thrown}`).toBe(ron);
      if (!byRon.ok) {
        expect(byRon.refusal.reason).toMatchObject({ code: 'ron-furiten', cause: 'discarded' });
        expect(thrown).toContain(discarded);
      }
      expect(win(thrown, wait, '6z').ok, `Tsumo on ${wait} after ${thrown}`).toBe(tsumo);
    }
  }
});

test('with nothing discarded, every wait can be won by Ron', () => {
  expect(furitenExampleWins([])).toEqual([
    { wait: '5s', tsumo: true, ron: true },
    { wait: '8s', tsumo: true, ron: true },
  ]);
});
