/**
 * The fu drill: single pieces of a hand, what each is worth and why.
 */
import { waitOf, type StandardReading } from './analysis';
import { meldLine, pairLine, pairValues, waitLine } from './fu';
import { ROUND_WIND } from './levels';
import { windName } from './names';
import { parseTiles } from './notation';
import { shuffle, type Random } from './random';
import type { Opponent } from './tablePlay';
import {
  ALL_KINDS,
  DRAGON_KINDS,
  isDragon,
  isHonour,
  isTerminal,
  isTerminalOrHonour,
  isWind,
  rankOf,
  SUITED_KINDS,
  WIND_KINDS,
  WIND_TILES,
  type TileKind,
  type Wind,
} from './tiles';

export interface FuPiece {
  readonly type: 'sequence' | 'triplet' | 'kan' | 'pair' | 'wait';
  /** Without the winning tile, when that completes the piece. */
  readonly tiles: readonly TileKind[];
  /** The winning tile, for a wait and for a triplet it completes. */
  readonly winning?: TileKind;
  /** For a triplet: how the hand was won. */
  readonly won?: 'self-draw' | 'ron';
  /** For a triplet or Kan: called from another player's discard, the first of `tiles`. */
  readonly open?: true;
  /** For a called group: who discarded that tile; left out, the player on the left. */
  readonly from?: Opponent;
  /** For a pair. */
  readonly seat?: Wind;
}

export interface PieceFu {
  readonly fu: number;
  /** For the player. */
  readonly reason: string;
  /** How the fu are worked out, or why the rule gives this amount. */
  readonly working?: string;
}

/** Every answer there is, in order. */
export const PIECE_FU: readonly number[] = [0, 2, 4, 8, 16, 32];

const SIMPLES = SUITED_KINDS.filter((kind) => !isTerminalOrHonour(kind));
const OUTSIDE = ALL_KINDS.filter(isTerminalOrHonour);
const SEATS = Object.keys(WIND_TILES) as Wind[];
const OTHER_SEATS = SEATS.filter((seat) => seat !== ROUND_WIND);

/** From the plain triplet up, as the guide teaches it. */
function workingOf(type: 'triplet' | 'kan', kind: TileKind, concealed: boolean): string {
  const plain = meldLine({ type: 'triplet', tiles: parseTiles('222m') }, false)!.fu;
  const factors = [
    `${plain}`,
    concealed && '2 concealed',
    isTerminalOrHonour(kind) && (isHonour(kind) ? '2 honour' : '2 terminal'),
    type === 'kan' && '4 Kan',
  ].filter(Boolean);
  return factors.length > 1 ? factors.join(' × ') : `Base ${plain}, nothing doubles it`;
}

/** Why a pair earns 0, 2, or 4 fu. */
function pairWorking(kind: TileKind, seat: Wind | undefined): string {
  if (isDragon(kind)) return 'Dragons are always valued';
  const values = pairValues(kind, seat);
  if (values.length > 1) return `${windName(ROUND_WIND)} is both winds (2 + 2)`;
  if (values[0] === 'seat') return `${windName(seat!)} is your seat wind`;
  if (values[0] === 'round') return `${windName(ROUND_WIND)} is the prevalent wind`;
  if (isWind(kind)) return `${windName(SEATS[rankOf(kind) - 1]!)} is neither seat nor prevalent wind`;
  return isTerminal(kind) ? 'Number pairs add 0 fu, even 1s and 9s' : 'Number pairs add 0 fu';
}

/** What one piece adds, or that it adds nothing. */
export function fuOfPiece({ type, tiles, winning, won, open, seat }: FuPiece): PieceFu {
  const first = tiles[0]!;
  switch (type) {
    case 'sequence':
      return { fu: 0, reason: 'Sequences add 0 fu' };
    case 'triplet':
    case 'kan': {
      const byRon = Boolean(winning && won === 'ron');
      const { fu, reason } = meldLine(
        { type, tiles: winning ? [...tiles, winning] : tiles, open },
        !byRon,
      )!;
      return {
        fu,
        // The likeliest mistake is to count it as concealed.
        reason: byRon ? 'Completed from a discard, so not concealed' : reason,
        working: workingOf(type, first, !byRon && !open),
      };
    }
    case 'pair': {
      const line = pairLine(first, seat);
      return {
        fu: line?.fu ?? 0,
        reason: line?.reason ?? 'Not a valued pair',
        working: pairWorking(first, seat),
      };
    }
    case 'wait': {
      const held = [...tiles].sort((a, b) => rankOf(a) - rankOf(b));
      const all = [...held, winning!].sort((a, b) => rankOf(a) - rankOf(b));
      const win: StandardReading & { completes: number | 'pair' } =
        all.length === 2
          ? { shape: 'standard', melds: [], pair: first, completes: 'pair' }
          : { shape: 'standard', melds: [{ type: 'sequence', tiles: all }], pair: first, completes: 0 };
      const line = waitLine(win, winning!);
      const kind = waitOf(win, winning!);
      if (kind === 'single') {
        return { fu: line!.fu, reason: 'Pair wait', working: 'Only one tile kind completes the pair' };
      }
      const heldText = held.map(rankOf).join('-');
      if (kind === 'closed' || kind === 'edge') {
        return {
          fu: line!.fu,
          reason: line!.reason,
          working: `Only one tile kind completes ${heldText} (${rankOf(winning!)})`,
        };
      }
      const low = rankOf(held[0]!) - 1;
      const high = rankOf(held[1]!) + 1;
      return {
        fu: 0,
        reason: 'Two-sided wait',
        working: `Two tile kinds complete ${heldText} (${low} or ${high})`,
      };
    }
  }
}

/** A round: each rule once, on tiles picked at random, in random order. */
export function dealFuPieces(random: Random): FuPiece[] {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  /** Three in a row, from the lowest rank given. */
  const run = (lowest: readonly number[]) => {
    const low = pick(lowest);
    return parseTiles(`${low}${low + 1}${low + 2}${pick(['m', 'p', 's'])}`);
  };
  const kan = (kinds: readonly TileKind[]): FuPiece => {
    const kind = pick(kinds);
    return { type: 'kan', tiles: [kind, kind, kind, kind] };
  };
  const byRon = (kinds: readonly TileKind[]): FuPiece => {
    const kind = pick(kinds);
    return { type: 'triplet', tiles: [kind, kind], winning: kind, won: 'ron' };
  };
  const concealed = (kinds: readonly TileKind[]): FuPiece => {
    const kind = pick(kinds);
    // Already complete before a Ron, it is as concealed as one drawn.
    return random() < 0.5
      ? { type: 'triplet', tiles: [kind, kind, kind], won: 'ron' }
      : { type: 'triplet', tiles: [kind, kind], winning: kind, won: 'self-draw' };
  };
  const pair = (kind: TileKind, seat: Wind): FuPiece => ({ type: 'pair', tiles: [kind, kind], seat });
  const wait = (tiles: readonly TileKind[], at: number): FuPiece => ({
    type: 'wait',
    tiles: tiles.filter((_, index) => index !== at),
    winning: tiles[at]!,
  });

  const called = (type: 'triplet' | 'kan', kinds: readonly TileKind[]): FuPiece => {
    const kind = pick(kinds);
    return {
      type,
      tiles: Array<TileKind>(type === 'kan' ? 4 : 3).fill(kind),
      open: true,
      from: pick(['left', 'across', 'right']),
    };
  };

  const anywhere = [1, 2, 3, 4, 5, 6, 7];
  const seat = pick(OTHER_SEATS);
  const guest = pick(SEATS);
  const [low, high] = [random() < 0.5, random() < 0.5];
  const single = pick(SUITED_KINDS);
  return shuffle(
    [
      { type: 'sequence', tiles: run(anywhere) },
      byRon(SIMPLES),
      byRon(OUTSIDE),
      concealed(SIMPLES),
      concealed(OUTSIDE),
      kan(SIMPLES),
      kan(OUTSIDE),
      called('triplet', SIMPLES),
      called('triplet', OUTSIDE),
      called('kan', SIMPLES),
      called('kan', OUTSIDE),
      pair(pick(DRAGON_KINDS), pick(SEATS)),
      pair(WIND_TILES[ROUND_WIND], ROUND_WIND),
      pair(WIND_TILES[pick([seat, ROUND_WIND])], seat),
      pair(
        pick(WIND_KINDS.filter((kind) => kind !== WIND_TILES[guest] && kind !== WIND_TILES[ROUND_WIND])),
        guest,
      ),
      pair(pick(SUITED_KINDS), pick(SEATS)),
      wait(run(anywhere), 1),
      low ? wait(run([1]), 2) : wait(run([7]), 0),
      // Its lowest tile unless that is the 7 of 7-8-9, its highest unless the 3 of 1-2-3.
      high ? wait(run([2, 3, 4, 5, 6, 7]), 2) : wait(run([1, 2, 3, 4, 5, 6]), 0),
      wait([single, single], 1),
    ],
    random,
  );
}
