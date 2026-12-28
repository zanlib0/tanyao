/**
 * The fu drill: single pieces of a hand, what each is worth and why.
 */
import type { StandardReading } from './analysis';
import { meldLine, pairLine, waitLine } from './fu';
import { ROUND_WIND } from './levels';
import { parseTiles } from './notation';
import { shuffle, type Random } from './random';
import type { Opponent } from './tablePlay';
import {
  ALL_KINDS,
  DRAGON_KINDS,
  isHonour,
  isTerminalOrHonour,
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
  /** How the fu of a triplet or Kan are worked out. */
  readonly working?: string;
}

/** Every answer there is, in order. */
export const PIECE_FU: readonly number[] = [0, 2, 4, 8, 16, 32];

/** From the plain triplet up, as the guide teaches it. None when nothing doubles it. */
function workingOf(type: 'triplet' | 'kan', kind: TileKind, concealed: boolean): string | undefined {
  const plain = meldLine({ type: 'triplet', tiles: parseTiles('222m') }, false)!.fu;
  const factors = [
    `${plain}`,
    concealed && '2 concealed',
    isTerminalOrHonour(kind) && (isHonour(kind) ? '2 honour' : `2 for ${rankOf(kind)}`),
    type === 'kan' && '4 Kan',
  ].filter(Boolean);
  return factors.length > 1 ? factors.join(' × ') : undefined;
}

/** What one piece adds, or that it adds nothing. */
export function fuOfPiece({ type, tiles, winning, won, open, seat }: FuPiece): PieceFu {
  const first = tiles[0]!;
  switch (type) {
    case 'sequence':
      return { fu: 0, reason: 'Sequences add nothing' };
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
        reason: byRon ? 'Completed by Ron, so not concealed' : reason,
        working: workingOf(type, first, !byRon && !open),
      };
    }
    case 'pair':
      return pairLine(first, seat) ?? { fu: 0, reason: 'Not a dragon, seat wind or round wind' };
    case 'wait': {
      const all = [...tiles, winning!].sort((a, b) => rankOf(a) - rankOf(b));
      const win: StandardReading & { completes: number | 'pair' } =
        all.length === 2
          ? { shape: 'standard', melds: [], pair: first, completes: 'pair' }
          : { shape: 'standard', melds: [{ type: 'sequence', tiles: all }], pair: first, completes: 0 };
      return waitLine(win, winning!) ?? { fu: 0, reason: 'Two-sided wait' };
    }
  }
}

const SIMPLES = SUITED_KINDS.filter((kind) => !isTerminalOrHonour(kind));
const OUTSIDE = ALL_KINDS.filter(isTerminalOrHonour);
const SEATS = Object.keys(WIND_TILES) as Wind[];
const OTHER_SEATS = SEATS.filter((seat) => seat !== ROUND_WIND);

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
