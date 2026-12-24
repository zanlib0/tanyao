import { describe, expect, test } from 'vitest';
import { getLevel, type LevelConfig } from './levels';
import { formatTiles } from './notation';
import { act, drawsLeft, revealedIndicators, revealedUradora, startRound, type Action, type Refusal, type RoundState } from './round';
import type { Tile } from './tiles';
import { dealRound, fixedDeal, type FixedDeal } from './wall';

const baby = getLevel('baby');

const start = (fixed: FixedDeal, level: LevelConfig = baby) =>
  startRound(level, fixedDeal(level, fixed));

/** Applies an action that must be accepted. */
function play(state: RoundState, ...actions: Action[]): RoundState {
  return actions.reduce((current, action) => {
    const result = act(current, action);
    if (!result.ok) throw new Error(`${action.type} refused: ${result.refusal.message}`);
    return result.state;
  }, state);
}

function refusal(state: RoundState, action: Action): Refusal {
  const before = structuredClone(state);
  const result = act(state, action);
  if (result.ok) throw new Error(`${action.type} was accepted`);
  expect(state).toEqual(before);
  return result.refusal;
}

const draw: Action = { type: 'draw' };
const win: Action = { type: 'win' };
const riichi: Action = { type: 'riichi' };
const discard = (tile: Tile): Action => ({ type: 'discard', tileId: tile.id });
const tsumogiri = (state: RoundState) => play(state, discard(state.drawn!));
const kinds = (tiles: readonly Tile[]) => formatTiles(tiles.map((tile) => tile.kind));
const held = (state: RoundState, kind: string) => state.hand.find((tile) => tile.kind === kind)!;

/** No tile completes it, so discarding every draw never wins. */
const HOPELESS = '147m258p369s1p';

describe('drawing and discarding', () => {
  test('a round starts before the first draw with the hand sorted', () => {
    const state = start({ hand: '9s1m5p3m2p7s4p6m8s1s' });
    expect(state.phase).toBe('awaiting-draw');
    expect(kinds(state.hand)).toBe('136m245p1789s');
    expect(state.drawn).toBeNull();
    expect(drawsLeft(state)).toBe(17);
  });

  test('the drawn tile is kept apart, and a discard sorts the rest', () => {
    let state = play(start({ hand: HOPELESS, draws: '2m' }), draw);
    expect(state.phase).toBe('awaiting-discard');
    expect(state.drawn!.kind).toBe('2m');
    expect(kinds(state.hand)).toBe('147m1258p369s');
    expect(drawsLeft(state)).toBe(16);

    const gone = held(state, '7m');
    state = play(state, discard(gone));
    expect(state.phase).toBe('awaiting-draw');
    expect(state.drawn).toBeNull();
    expect(kinds(state.hand)).toBe('124m1258p369s');
    expect(state.discards).toEqual([{ tile: gone, turn: 1, riichi: false }]);
  });

  test('17 draws, then the hand ends as a draw', () => {
    let state = start({ hand: HOPELESS });
    for (let turn = 1; turn <= 17; turn++) {
      expect(state.phase).toBe('awaiting-draw');
      state = tsumogiri(play(state, draw));
    }
    expect(state.phase).toBe('drawn-out');
    expect(state.discards).toHaveLength(17);
    expect(drawsLeft(state)).toBe(0);
    expect(state.win).toBeNull();
    for (const action of [draw, win, riichi]) {
      expect(refusal(state, action).reason).toEqual({ code: 'round-over' });
    }
  });

  test('the draw limit comes from the level and seat', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 2 } };
    const state = tsumogiri(play(tsumogiri(play(start({ hand: HOPELESS }, level), draw)), draw));
    expect(state.phase).toBe('drawn-out');
  });

  test('actions out of turn are refused', () => {
    const state = start({ hand: HOPELESS });
    const first = state.hand[0]!;
    for (const action of [win, riichi, discard(first)]) {
      expect(refusal(state, action).reason).toEqual({ code: 'not-drawn' });
    }
    const drawn = play(state, draw);
    expect(refusal(drawn, draw).reason).toEqual({ code: 'already-drawn' });
    expect(refusal(drawn, { type: 'discard', tileId: -1 }).reason).toEqual({ code: 'tile-not-held' });
    expect(refusal(drawn, { type: 'cancel-riichi' }).reason).toEqual({ code: 'riichi-not-chosen' });
  });

  test('every physical tile stays in exactly one place', () => {
    const deal = dealRound(baby, 99);
    const everywhere = (state: RoundState) =>
      [...state.hand, ...(state.drawn ? [state.drawn] : []), ...state.live, ...state.discards.map((d) => d.tile)]
        .map((tile) => tile.id)
        .sort((a, b) => a - b);
    let state = startRound(baby, deal);
    const all = everywhere(state);
    for (let turn = 0; turn < 17; turn++) {
      state = play(state, draw);
      expect(everywhere(state)).toEqual(all);
      state = play(state, discard(state.hand[turn % 10]!));
      expect(everywhere(state)).toEqual(all);
    }
  });

  test('a deal for another level is rejected', () => {
    expect(() => startRound(getLevel('junior'), dealRound(baby, 1))).toThrow();
  });
});

describe('Win', () => {
  test('a complete hand wins and is scored, with its groups as tiles', () => {
    const state = play(start({ hand: '345p666s789s9p', draws: '9p' }), draw, win);
    expect(state.phase).toBe('won');
    const result = state.win!;
    expect(result.winningTile).toBe(state.drawn);
    expect(result.groups.map(kinds)).toEqual(['345p', '666s', '789s', '99p']);
    expect(result.winningGroup).toBe(3);
    expect(result.groups[3]).toContainEqual(state.drawn);
    expect(result.groups.flat().map((t) => t.id).sort()).toEqual(
      [...state.hand, state.drawn!].map((t) => t.id).sort(),
    );
    expect(result.score.payment).toEqual({ each: 300, total: 900 });
    expect(refusal(state, discard(state.hand[0]!)).reason).toEqual({ code: 'round-over' });
  });

  test('a wrong declaration says what is missing and changes nothing', () => {
    const state = play(start({ hand: '345p666s789s1p', draws: '9p' }), draw);
    const refused = refusal(state, win);
    expect(refused.reason).toEqual({ code: 'incomplete-hand', melds: 3, hasPair: false });
    expect(refused.message).toBe('You have three melds. You still need a pair.');
  });

  test('discarding from a complete hand is recorded as a missed win', () => {
    let state = play(start({ hand: '345p666s789s9p', draws: '1m9p' }), draw);
    state = tsumogiri(state);
    expect(state.missedWins).toEqual([]);
    state = play(state, draw);
    const { drawn } = state;
    const gone = held(state, '3p');
    state = play(state, discard(gone));
    expect(state.phase).toBe('awaiting-draw');
    expect(state.missedWins).toHaveLength(1);
    const [missed] = state.missedWins;
    expect(missed).toMatchObject({ turn: 2, winningTile: drawn, discarded: gone });
    expect(kinds(missed!.tiles)).toBe('34599p666789s');
  });
});

describe('Riichi', () => {
  const READY = '234678s33p77p';

  test('declare, then win: Riichi, Menzen Tsumo and Tanyao pay 1000 each', () => {
    let state = play(start({ hand: READY, draws: '1m3p' }), draw, riichi);
    expect(state.choosingRiichi).toBe(true);
    expect(state.riichi).toBeNull();
    state = tsumogiri(state);
    expect(state.choosingRiichi).toBe(false);
    expect(state.riichi).toEqual({ turn: 1 });
    expect(state.discards[0]!.riichi).toBe(true);
    state = play(state, draw, win);
    expect(state.win!.score.yaku.map((y) => y.id)).toEqual(['menzen-tsumo', 'riichi', 'tanyao']);
    expect(state.win!.score.payment).toEqual({ each: 1000, total: 3000 });
  });

  test('it can be cancelled before discarding', () => {
    const state = play(start({ hand: READY, draws: '1m' }), draw, riichi, { type: 'cancel-riichi' });
    expect(state.choosingRiichi).toBe(false);
    expect(tsumogiri(state).discards[0]!.riichi).toBe(false);
  });

  test('pressing it is accepted even when no discard would be valid', () => {
    const state = play(start({ hand: HOPELESS, draws: '2m' }), draw, riichi);
    const refused = refusal(state, discard(state.drawn!));
    expect(refused.reason).toEqual({ code: 'riichi-not-ready', discard: '2m', heldOut: [] });
    expect(refused.message).toContain('(2) ryan-man');
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-already-chosen' });
  });

  test('a tile already held four times is not a wait', () => {
    const state = play(start({ hand: '1111m234p567s', draws: '9p' }), draw, riichi);
    const refused = refusal(state, discard(state.drawn!));
    expect(refused.reason).toEqual({ code: 'riichi-not-ready', discard: '9p', heldOut: ['1m'] });
    expect(refused.message).toContain('all four');
  });

  test('it needs a draw to remain', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 1 } };
    const state = play(start({ hand: READY, draws: '1m' }, level), draw);
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-no-draws-left' });
  });

  test('a level without Riichi refuses it', () => {
    const state = play(start({ hand: READY, draws: '1m' }, { ...baby, riichi: false }), draw);
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-not-in-level' });
  });

  test('locks the hand, and a winning tile thrown away is a missed win', () => {
    let state = tsumogiri(play(start({ hand: READY, draws: '1m3p' }), draw, riichi));
    state = play(state, draw);
    expect(refusal(state, discard(state.hand[0]!)).reason).toEqual({ code: 'hand-locked' });
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-already-declared' });
    state = tsumogiri(state);
    expect(state.discards[1]!.riichi).toBe(false);
    expect(state.missedWins).toHaveLength(1);
  });

  test('Win while still choosing the discard wins without Riichi', () => {
    const state = play(start({ hand: READY, draws: '3p' }), draw, riichi, win);
    expect(state.choosingRiichi).toBe(false);
    expect(state.win!.score.yaku.map((y) => y.id)).toEqual(['menzen-tsumo', 'tanyao']);
  });
});

test('dora indicators are shown only where the level has dora', () => {
  expect(revealedIndicators(startRound(baby, dealRound(baby, 1)))).toEqual([]);
  const junior = getLevel('junior');
  const deal = dealRound(junior, 1);
  expect(revealedIndicators(startRound(junior, deal))).toEqual([deal.doraIndicators[0]]);
});

describe('dora in a Junior round', () => {
  const junior = getLevel('junior');
  const fixed: FixedDeal = {
    hand: '234678s333p678m7p',
    draws: '1m7p',
    doraIndicators: '2p',
    uraIndicators: '6p',
  };

  test('the indicator shows from the start; uradora only after a Riichi win', () => {
    let state = play(start(fixed, junior), draw);
    expect(kinds(revealedIndicators(state))).toBe('2p');
    expect(revealedUradora(state)).toEqual([]);
    state = play(state, riichi, discard(state.drawn!), draw, win);
    expect(kinds(revealedUradora(state))).toBe('6p');
    expect(state.win!.score).toMatchObject({ dora: 3, uradora: 2 });
    expect(state.win!.groups.map(kinds)).toEqual(['678m', '333p', '234s', '678s', '77p']);
  });

  test('without Riichi there are no uradora', () => {
    let state = play(start(fixed, junior), draw);
    state = play(state, discard(state.drawn!), draw, win);
    expect(revealedUradora(state)).toEqual([]);
    expect(state.win!.score).toMatchObject({ dora: 3, uradora: 0 });
  });
});
