/** The fu drill: single pieces of a closed hand, what each is worth and why. */
import type { StandardReading } from './analysis';
import { countFu, meldLine, pairLine, waitLine } from './fu';
import { ROUND_WIND } from './levels';
import { parseTiles } from './notation';
import { shuffle, type Random } from './random';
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
export function fuOfPiece({ type, tiles, winning, won, seat }: FuPiece): PieceFu {
  const first = tiles[0]!;
  switch (type) {
    case 'sequence':
      return { fu: 0, reason: 'Sequences add nothing' };
    case 'triplet':
    case 'kan': {
      const concealed = !(winning && won === 'ron');
      const { fu, reason } = meldLine(
        { type, tiles: winning ? [...tiles, winning] : tiles },
        concealed,
      )!;
      return {
        fu,
        // The likeliest mistake is to count it as concealed.
        reason: concealed ? reason : 'Completed by Ron, so not concealed',
        working: workingOf(type, first, concealed),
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

const CLOSED: FuPiece = { type: 'wait', tiles: parseTiles('46p'), winning: '5p' };
const RED: FuPiece = { type: 'pair', tiles: parseTiles('77z'), seat: 'south' };

/** The pieces the guide values, by the rule each belongs to. */
export const GUIDE_PIECES: Readonly<Record<'triplets' | 'pairs' | 'waits', readonly FuPiece[]>> = {
  triplets: [
    { type: 'triplet', tiles: parseTiles('55p'), winning: '5p', won: 'ron' },
    { type: 'triplet', tiles: parseTiles('555p'), won: 'self-draw' },
    { type: 'triplet', tiles: parseTiles('999p'), won: 'self-draw' },
    { type: 'kan', tiles: parseTiles('9999p') },
  ],
  pairs: [RED, { type: 'pair', tiles: parseTiles('11z'), seat: ROUND_WIND }],
  waits: [
    CLOSED,
    { type: 'wait', tiles: parseTiles('12s'), winning: '3s' },
    { type: 'wait', tiles: parseTiles('8m'), winning: '8m' },
  ],
};

/** The guide's example, group by group. It is drawn with the 5 of dots. */
const EXAMPLE_PIECES: readonly FuPiece[] = [
  { type: 'triplet', tiles: parseTiles('111m'), won: 'self-draw' },
  { type: 'sequence', tiles: parseTiles('678m') },
  { type: 'sequence', tiles: parseTiles('234s') },
  CLOSED,
  RED,
];

const countExample = (selfDrawn: boolean, pinfu = false) =>
  countFu(
    {
      shape: 'standard',
      melds: [
        { type: 'triplet', tiles: parseTiles('111m') },
        { type: 'sequence', tiles: parseTiles('678m') },
        { type: 'sequence', tiles: parseTiles('234s') },
        { type: 'sequence', tiles: parseTiles('456p') },
      ],
      pair: '7z',
      completes: 3,
    },
    '5p',
    { selfDrawn, seat: 'south' },
    pinfu,
  );

/** The fu a hand starts from, before its extras: the first two lines. */
const startOf = (selfDrawn: boolean) =>
  countExample(selfDrawn).lines.slice(0, 2).reduce((sum, { fu }) => sum + fu, 0);

const { lines, sum, total } = countExample(true);

/** The amounts the guide gives for whole hands, counted by the rules. */
export const GUIDE_HANDS = {
  sevenPairs: {
    tiles: '11m 44m 77m 33p 88p 55s 22z',
    fu: countFu({ shape: 'seven-pairs', pairs: [] }, '1m', { selfDrawn: true }, false).total,
  },
  pinfu: {
    tiles: '234m 567m 345p 789s 22p',
    selfDraw: countExample(true, true).total,
    ron: countExample(false, true).total,
  },
  start: { selfDraw: startOf(true), ron: startOf(false) },
  example: {
    pieces: EXAMPLE_PIECES,
    /** The start, then each extra. */
    adds: [startOf(true), ...lines.slice(2).map(({ fu }) => fu)],
    sum,
    total,
  },
};
