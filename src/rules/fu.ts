/** Counting fu, and turning fu and han into payments. */
import { waitOf, type Meld, type WinReading } from './analysis';
import { ROUND_WIND } from './levels';
import {
  isDragon,
  isHonour,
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
  /**
   * Paid by each opponent; where East pays differently, by each of the other
   * two. By Ron it is 0: see `fromDiscarder`.
   */
  readonly each: number;
  /** Paid by East, when the player is not East and fu are counted. */
  readonly fromEast?: number;
  /** By Ron only: the discarder pays it all. */
  readonly fromDiscarder?: number;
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

/** `5`, `6–7`, `13+`: the han that share a limit, from its lowest. */
export function hanRange(lowest: number): string {
  const next = LIMITS[LIMITS.findIndex(({ han }) => han === lowest) - 1]?.han;
  if (!next) return `${lowest}+`;
  return next - lowest > 1 ? `${lowest}–${next - 1}` : `${lowest}`;
}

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

/** Null when it adds nothing, as below. `concealed` is false for a triplet finished by Ron. */
export function meldLine(meld: Meld, concealed: boolean): FuLine | null {
  if (meld.type === 'sequence') return null;
  const kind = meld.tiles[0]!;
  const double = isTerminalOrHonour(kind);
  const kan = meld.type === 'kan';
  const hidden = !meld.open && (kan || concealed);
  const fu = (kan ? 8 : 2) * (hidden ? 2 : 1) * (double ? 2 : 1);
  const name = kan ? 'Kan' : 'triplet';
  const called = meld.open
    ? `Open ${name}`
    : kan
      ? 'Closed Kan'
      : concealed
        ? 'Concealed triplet'
        : 'Triplet';
  return { fu, reason: `${called} of ${many(kind)}`, tiles: meld.tiles };
}

export function pairLine(pair: TileKind, seat: Wind | undefined): FuLine | null {
  const values = pairValues(pair, seat);
  if (values.length === 0) return null;
  const what =
    values.length > 1
      ? 'Seat and round wind'
      : { dragon: 'Dragon', seat: 'Seat wind', round: 'Round wind' }[values[0]!];
  return { fu: values.length * 2, reason: `${what} pair`, tiles: [pair, pair] };
}

export function waitLine(win: WinReading, winningTile: TileKind): FuLine | null {
  if (win.shape !== 'standard') return null;
  const wait = waitOf(win, winningTile);
  if (wait === 'open' || wait === 'triplet') return null;
  if (wait === 'single') {
    return {
      fu: 2,
      reason: 'Single wait',
      tiles: [win.pair, win.pair],
    };
  }
  const reason = wait === 'closed' ? 'Closed wait' : 'Edge wait';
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
  if (win.shape === 'seven-pairs') return flat(25, 'Seven Pairs');
  if (pinfu) return context.selfDrawn ? flat(20, 'Pinfu self-draw') : flat(30, 'Pinfu by Ron');
  if (win.shape !== 'standard') throw new Error('Thirteen Orphans has no fu');

  const open = win.melds.some((meld) => meld.open);
  const lines = [
    { fu: 20, reason: 'Base' },
    context.selfDrawn ? { fu: 2, reason: 'Self-draw' } : open ? null : { fu: 10, reason: 'Closed Ron' },
    ...win.melds.map((meld, index) =>
      meldLine(meld, context.selfDrawn || win.completes !== index),
    ),
    pairLine(win.pair, context.seat),
    waitLine(win, winningTile),
  ].filter((line): line is FuLine => line !== null);
  // Only an open Ron with nothing but the base comes to 20.
  if (!context.selfDrawn && lines.length === 1) lines.push({ fu: 10, reason: 'Open Ron, never under 30' });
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

export const roundUp = (points: number) => Math.ceil(points / 100) * 100;

/** For a self-draw: East pays and is paid double. Each payment is rounded up on its own. */
export function paymentFor(base: number, seat: Wind): Payment {
  const double = roundUp(2 * base);
  if (seat === 'east') return { each: double, total: 3 * double };
  const single = roundUp(base);
  return { fromEast: double, each: single, total: double + 2 * single };
}

/** How many times the base points a discarder pays. */
const ronShare = (seat: Wind) => (seat === 'east' ? 6 : 4);

/** For a Ron: the discarder pays for all three. */
export function ronPaymentFor(base: number, seat: Wind): Payment {
  const paid = roundUp(ronShare(seat) * base);
  return { each: 0, fromDiscarder: paid, total: paid };
}

export const rounded = (exact: number, paid: number, show: (points: number) => string = String) =>
  exact === paid ? show(exact) : `${show(exact)}, rounded up to ${show(paid)}`;

/** What a hand is worth: what it takes by Ron, however it was won. */
export const worthOf = (base: number, seat: Wind): number => ronPaymentFor(base, seat).total;

const withComma = (points: number) => points.toLocaleString('en');
const capital = (limit: Limit) => limit.replace(/^./, (c) => c.toUpperCase());

/**
 * How fu and han became what the hand is worth, a sum to a step, then any share
 * of a self-draw that had to be rounded up. Not for a hand without a yaku.
 */
export function explainWorth(
  score: {
    readonly fu?: Pick<Fu, 'total'>;
    readonly han: number;
    readonly yakuman: number;
    readonly base?: number;
    readonly limit?: Limit | null;
    readonly worth: number;
    readonly payment: Payment;
  },
  seat: Wind,
): string[] {
  const { fu, han, yakuman, limit, worth, payment } = score;
  const base = score.base!;
  const asEast = seat === 'east' ? ', as East' : '';
  const steps: string[] = [];
  if (yakuman > 0) {
    steps.push(`${yakuman > 1 ? `${yakuman} yakuman` : 'Yakuman'}${asEast}: ${withComma(worth)}`);
  } else if (han >= 5) {
    steps.push(`${capital(limit!)}, ${han} han${asEast}: ${withComma(worth)}`);
  } else {
    const doubled = fu!.total * 2 ** (2 + han);
    const times = ronShare(seat);
    steps.push(
      `${fu!.total} fu doubled ${2 + han} times: ${withComma(doubled)}` +
        (limit ? `, mangan caps it at ${withComma(base)}` : ''),
      `${times} times that${asEast}: ${rounded(times * base, worth, withComma)}`,
    );
  }
  if (payment.fromDiscarder !== undefined) return steps;
  if (payment.fromEast === undefined) {
    // A third is seldom a whole number, so only what it comes to is given.
    return worth === payment.total ? steps : [...steps, `Each pays a third, rounded up to ${withComma(payment.each)}`];
  }
  const shares = [
    ['East pays half', worth / 2, payment.fromEast],
    ['Others pay a quarter', worth / 4, payment.each],
  ] as const;
  return [
    ...steps,
    ...shares
      .filter(([, exact, paid]) => exact !== paid)
      .map(([who, exact, paid]) => `${who}: ${rounded(exact, paid, withComma)}`),
  ];
}

/** How fu and han became the payment, a sum to a step. Not for a hand without a yaku. */
export function explainPayment(
  score: {
    readonly fu?: Pick<Fu, 'total'>;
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
    first = yakuman > 1 ? `${yakuman} yakuman: ${base}` : `Yakuman: ${base}`;
  } else if (han >= 5) {
    first = `${capital(limit!)}, ${han} han: ${base}`;
  } else {
    const doubled = fu!.total * 2 ** (2 + han);
    first =
      `${fu!.total} fu doubled ${2 + han} times: ${doubled}` +
      (limit ? `, mangan caps it at ${base}` : '');
  }
  if (payment.fromDiscarder !== undefined) {
    const share = ronShare(seat);
    return [first, `Discarder pays ${share} times: ${rounded(share * base, payment.fromDiscarder)}`];
  }
  return seat === 'east'
    ? [first, `Each pays double: ${rounded(2 * base, payment.each)}`]
    : [
        first,
        `East pays double: ${rounded(2 * base, payment.fromEast!)}`,
        `Others pay ${rounded(base, payment.each)}`,
      ];
}
