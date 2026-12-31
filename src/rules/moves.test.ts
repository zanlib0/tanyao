import { isDeepStrictEqual } from 'node:util';
import { expect, test } from 'vitest';
import { getLevel, type LevelId } from './levels';
import { play, recordMove, replayMoves, startPlay } from './moves';
import { createRandom } from './random';
import type { Action, RoundState } from './round';
import { dealRound, fixedDeal } from './wall';

/** Everything that might be tried at any point, discards oftenest. */
function anyAction(state: RoundState, random: () => number): Action {
  const held = [...state.hand, ...(state.drawn ? [state.drawn] : [])];
  const roll = random();
  if (roll < 0.1) return { type: 'riichi' };
  if (roll < 0.15) return { type: 'cancel-riichi' };
  if (roll < 0.3) return { type: 'kan' };
  if (roll < 0.45) return { type: 'win' };
  const at = roll < 0.75 ? held.length - 1 : Math.floor(random() * held.length);
  return { type: 'discard', tileId: held[at]!.id };
}

test.each<LevelId>(['baby', 'junior', 'family', 'riichi'])(
  'whatever is played in %s is played again from its record',
  (id) => {
    const level = getLevel(id);
    for (let seed = 0; seed < 50; seed++) {
      const random = createRandom(seed + 1);
      const deal = dealRound(level, seed);
      let state = startPlay(level, deal);
      let moves = '';
      const states: RoundState[] = [state];
      for (let step = 0; step < 120; step++) {
        if (state.phase === 'won' || state.phase === 'drawn-out') break;
        const action = anyAction(state, random);
        const result = play(state, action);
        if (!result.ok) continue;
        moves = recordMove(moves, state, action, result.state);
        state = result.state;
        if (action.type === 'cancel-riichi') {
          states.pop();
          if (!isDeepStrictEqual(states.at(-1), state)) expect(states.at(-1)).toEqual(state);
        } else {
          states.push(state);
        }
      }
      const replayed = replayMoves(level, deal, moves);
      if (!isDeepStrictEqual(replayed, states)) expect(replayed).toEqual(states);
    }
    expect(level.id).toBe(id);
  },
);

// Four 9p to be had, on the second draw.
const level = getLevel('riichi');
const deal = fixedDeal(level, { hand: '999p111m234s567s1z', draws: '5z9p', replacements: '6z' });

test('a Kan is recorded and replayed, and a Riichi cancelled leaves no trace', () => {
  let state = startPlay(level, deal);
  let moves = '';
  const make = (action: Action) => {
    const result = play(state, action);
    if (!result.ok) throw new Error(result.refusal.message);
    moves = recordMove(moves, state, action, result.state);
    state = result.state;
  };
  make({ type: 'discard', tileId: state.drawn!.id });
  make({ type: 'riichi' });
  make({ type: 'cancel-riichi' });
  expect(moves).toBe('d');
  make({ type: 'kan' });
  expect(moves).toMatch(/^dk.$/);
  expect(replayMoves(level, deal, moves)!.at(-1)).toEqual(state);
});

test.each([
  ['a character that is no move', 'd!'],
  ['a capital', 'D'],
  ['a place past the end of the hand', 'z'],
  ['repeated unknown places', 'zz'],
  ['an encoded tag', '%3Cb%3E'],
  ['a win that is not there', 'w'],
  ['a Kan of a tile held once', 'k0'],
  ['a Kan with no place', 'k'],
  ['Riichi twice', 'rr'],
  ['Riichi twice after a discard', '0rr'],
  ['a discard from the hand after Riichi', 'r'.concat('d', '0')],
  ['moves past the end of the hand', 'd'.repeat(40)],
])('refuses %s', (_, moves) => {
  expect(replayMoves(level, deal, moves)).toBeNull();
});
