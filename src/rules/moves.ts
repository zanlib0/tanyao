/**
 * A hand as it is played, and the short record of its moves that lets it be
 * played again, for an address. A character to a move, draws going without
 * saying: a discard is the place of the tile among the hand and the drawn tile
 * (in base 36), `r` is Riichi, `w` a win, and `k` with a place is the Kan of the
 * tile there.
 */
import type { LevelConfig } from './levels';
import { act, startRound, type Action, type ActionResult, type RoundState } from './round';
import type { Tile } from './tiles';
import type { Deal } from './wall';

/**
 * The next draw is taken as soon as there is one to take. A draw is never a
 * decision, so a button or a timed pause would only slow the player.
 */
function drawIfDue(state: RoundState): RoundState {
  if (state.phase !== 'awaiting-draw') return state;
  const result = act(state, { type: 'draw' });
  return result.ok ? result.state : state;
}

export const startPlay = (level: LevelConfig, deal: Deal): RoundState =>
  drawIfDue(startRound(level, deal));

/** `act`, and the draw that follows. */
export function play(state: RoundState, action: Action): ActionResult {
  const result = act(state, action);
  return result.ok ? { ok: true, state: drawIfDue(result.state) } : result;
}

const held = ({ hand, drawn }: RoundState): readonly Tile[] => (drawn ? [...hand, drawn] : hand);

/** The record with an accepted move added: the move made `after` out of `before`. */
export function recordMove(
  moves: string,
  before: RoundState,
  action: Action,
  after: RoundState,
): string {
  const place = (found: (tile: Tile) => boolean) => held(before).findIndex(found).toString(36);
  switch (action.type) {
    case 'draw':
      return moves;
    case 'discard':
      return moves + place((tile) => tile.id === action.tileId);
    case 'riichi':
      return `${moves}r`;
    // As if it had never been pressed.
    case 'cancel-riichi':
      return moves.slice(0, -1);
    case 'win':
      return `${moves}w`;
    case 'kan': {
      const { kind } = after.kans.at(-1)![0]!;
      return `${moves}k${place((tile) => tile.kind === kind)}`;
    }
  }
}

/** The move at this point of a record, and where the next begins. Null if it is none. */
function readMove(state: RoundState, moves: string, at: number): [Action, number] | null {
  const code = moves[at]!;
  if (code === 'r') return [{ type: 'riichi' }, at + 1];
  if (code === 'w') return [{ type: 'win' }, at + 1];
  const kan = code === 'k';
  const digit = moves[kan ? at + 1 : at] ?? '';
  const tile = /^[0-9a-z]$/.test(digit) ? held(state)[parseInt(digit, 36)] : undefined;
  if (!tile) return null;
  return kan
    ? [{ type: 'kan', kind: tile.kind }, at + 2]
    : [{ type: 'discard', tileId: tile.id }, at + 1];
}

/**
 * Every state the hand went through, from the deal to where the moves leave it.
 * Null if the record is damaged, or holds a move the rules refuse.
 */
export function replayMoves(
  level: LevelConfig,
  deal: Deal,
  moves: string,
): readonly [RoundState, ...RoundState[]] | null {
  let state = startPlay(level, deal);
  const states: [RoundState, ...RoundState[]] = [state];
  for (let at = 0; at < moves.length; ) {
    const read = readMove(state, moves, at);
    if (!read) return null;
    const result = play(state, read[0]);
    if (!result.ok) return null;
    state = result.state;
    states.push(state);
    at = read[1];
  }
  return states;
}
