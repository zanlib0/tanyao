/** Level 5: counting fu, and turning fu and han into payments. */
import { waitOf, type Meld, type WinReading } from './analysis';
import { ROUND_WIND } from './levels';
import {
  isDragon,
  isHonour,
  isTerminal,
  isTerminalOrHonour,
  rankOf,
  WIND_TILES,
  type TileKind,
  type Wind,
} from './tiles';

export interface FuLine {
  readonly fu: number;
  /** For the player. */
  readonly reason: string;
  /** The tiles the line is about. */
  readonly tiles?: readonly TileKind[];
}

export interface Fu {
  /** Only what adds something. */
  readonly lines: readonly FuLine[];
  /** The lines added up. */
  readonly sum: number;
  /** Rounded up to the next 10; Seven Pairs stays 25. */
  readonly total: number;
}

export type Limit = 'mangan' | 'haneman' | 'baiman' | 'sanbaiman' | 'yakuman';

export interface Payment {
  /** Paid by each opponent; where East pays differently, by each of the other two. */
  readonly each: number;
  /** Paid by East, when the player is not East and fu are counted. */
  readonly fromEast?: number;
  readonly total: number;
}

const YAKUMAN_BASE = 8000;
const LIMIT_BASE = 2000;
/** Lowest han of each fixed limit, highest first. */
export const LIMITS: readonly { han: number; points: number; limit: Limit }[] = [
  { han: 13, points: YAKUMAN_BASE, limit: 'yakuman' },
  { han: 11, points: 6000, limit: 'sanbaiman' },
  { han: 8, points: 4000, limit: 'baiman' },
  { han: 6, points: 3000, limit: 'haneman' },
  { han: 5, points: LIMIT_BASE, limit: 'mangan' },
];

const DRAGON_NAMES = ['White', 'Green', 'Red'];
const WIND_NAMES = ['East', 'South', 'West', 'North'];

/** `9s`, `East winds`, `Red dragons`. The tiles themselves are shown beside it. */
function many(kind: TileKind): string {
  if (!isHonour(kind)) return `${rankOf(kind)}s`;
  return isDragon(kind)
    ? `${DRAGON_NAMES[rankOf(kind) - 5]!} dragons`
    : `${WIND_NAMES[rankOf(kind) - 1]!} winds`;
}

/** What a pair of this kind is worth something for; nothing for most. */
export function pairValues(kind: TileKind, seat: Wind | undefined): ('dragon' | 'seat' | 'round')[] {
  if (isDragon(kind)) return ['dragon'];
  return [
    ...(seat && kind === WIND_TILES[seat] ? ['seat' as const] : []),
    ...(kind === WIND_TILES[ROUND_WIND] ? ['round' as const] : []),
  ];
}

function meldLine(meld: Meld, concealed: boolean): FuLine | null {
  if (meld.type === 'sequence') return null;
  const kind = meld.tiles[0]!;
  const double = isTerminalOrHonour(kind);
  const kan = meld.type === 'kan';
  const fu = (kan ? 16 : concealed ? 4 : 2) * (double ? 2 : 1);
  const called = kan ? 'Closed Kan' : concealed ? 'Concealed triplet' : 'Triplet';
  const why = isTerminal(kind) ? ', a terminal' : isHonour(kind) ? ', an honour' : '';
  return { fu, reason: `${called} of ${many(kind)}${why}`, tiles: meld.tiles };
}

function pairLine(pair: TileKind, seat: Wind | undefined): FuLine | null {
  const values = pairValues(pair, seat);
  if (values.length === 0) return null;
  const why = isDragon(pair)
    ? ''
    : values.length > 1
      ? ', both your seat wind and the round wind'
      : values[0] === 'seat'
        ? ', your seat wind'
        : ', the round wind';
  return { fu: values.length * 2, reason: `Pair of ${many(pair)}${why}`, tiles: [pair, pair] };
}

function waitLine(win: WinReading, winningTile: TileKind): FuLine | null {
  if (win.shape !== 'standard') return null;
  const wait = waitOf(win, winningTile);
  if (wait === 'open' || wait === 'triplet') return null;
  if (wait === 'single') {
    return {
      fu: 2,
      reason: 'Single wait: your winning tile completed the pair',
      tiles: [win.pair, win.pair],
    };
  }
  const reason =
    wait === 'closed'
      ? 'Closed wait: you won on the middle tile of a sequence'
      : `Edge wait: ${rankOf(winningTile) === 3 ? '1-2 could only take a 3' : '8-9 could only take a 7'}`;
  return { fu: 2, reason, tiles: win.melds[win.completes as number]!.tiles };
}

/** The fu of one reading of a winning hand. A yakuman has none to count. */
export function countFu(
  win: WinReading,
  winningTile: TileKind,
  context: { readonly selfDrawn: boolean; readonly seat?: Wind },
  pinfu: boolean,
): Fu {
  const flat = (fu: number, reason: string): Fu => ({ lines: [{ fu, reason }], sum: fu, total: fu });
  if (win.shape === 'seven-pairs') return flat(25, 'Seven Pairs: always 25, never rounded');
  if (pinfu) return flat(20, 'Pinfu drawn yourself: a flat 20, with nothing added');
  if (win.shape !== 'standard') throw new Error('Thirteen Orphans has no fu');

  const lines = [
    { fu: 20, reason: 'Every winning hand starts with this' },
    context.selfDrawn ? { fu: 2, reason: 'You drew the winning tile yourself' } : null,
    ...win.melds.map((meld, index) =>
      meldLine(meld, context.selfDrawn || win.completes !== index),
    ),
    pairLine(win.pair, context.seat),
    waitLine(win, winningTile),
  ].filter((line): line is FuLine => line !== null);
  const sum = lines.reduce((total, line) => total + line.fu, 0);
  return { lines, sum, total: Math.ceil(sum / 10) * 10 };
}

/** The base points that payments are multiples of. */
export function basePoints(
  fu: number,
  han: number,
  yakuman: number,
): { points: number; limit: Limit | null } {
  if (yakuman > 0) return { points: yakuman * YAKUMAN_BASE, limit: 'yakuman' };
  const fixed = LIMITS.find((entry) => han >= entry.han);
  if (fixed) return { points: fixed.points, limit: fixed.limit };
  const points = fu * 2 ** (2 + han);
  return points >= LIMIT_BASE ? { points: LIMIT_BASE, limit: 'mangan' } : { points, limit: null };
}

const roundUp = (points: number) => Math.ceil(points / 100) * 100;

/** East pays and is paid double. Each payment is rounded up on its own. */
export function paymentFor(base: number, seat: Wind): Payment {
  const double = roundUp(2 * base);
  if (seat === 'east') return { each: double, total: 3 * double };
  const single = roundUp(base);
  return { fromEast: double, each: single, total: double + 2 * single };
}

/** How fu and han became the payment, a sentence or two to a step. */
export function explainPayment(
  score: {
    readonly fu?: Fu;
    readonly han: number;
    readonly yakuman: number;
    readonly base?: number;
    readonly limit?: Limit | null;
    readonly payment: Payment;
  },
  seat: Wind,
): string[] {
  const { fu, han, yakuman, limit, payment } = score;
  const base = score.base!;
  let first: string;
  if (yakuman > 0) {
    first =
      yakuman > 1
        ? `${yakuman} yakuman add up, at ${YAKUMAN_BASE} each: ${base} base points. Fu and han are not counted.`
        : `A yakuman is worth ${base} base points. Fu and han are not counted.`;
  } else if (han >= 5) {
    const name = limit === 'yakuman' ? 'a counted yakuman' : limit;
    first = `${han} han is ${name}: the base points are fixed at ${base}, and fu no longer matter.`;
  } else {
    const doubled = fu!.total * 2 ** (2 + han);
    first =
      `Double ${fu!.total} fu ${2 + han} times, twice for any hand and once for each han: ${doubled}. ` +
      (limit
        ? `That reaches the limit called mangan, so the base points stop at ${base}.`
        : 'These are the base points.');
  }
  const rounded = (exact: number, paid: number) =>
    exact === paid ? `${exact}` : `${exact}, rounded up to ${paid}`;
  return seat === 'east'
    ? [first, `You are East, so each opponent pays twice that, ${rounded(2 * base, payment.each)}.`]
    : [
        first,
        `East pays twice that, ${rounded(2 * base, payment.fromEast!)}.`,
        `The other two pay ${rounded(base, payment.each)}.`,
      ];
}
