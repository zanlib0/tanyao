/** The fu drill's third set: fu and han, and the payment they make. */
import { basePoints, LIMITS, paymentFor, ronPaymentFor, rounded, roundUp, type Limit, type Payment } from './fu';
import { ROUND_WIND } from './levels';
import { shuffle, type Random } from './random';
import { WIND_TILES, type Wind } from './tiles';

/** A closed hand, as far as its payment needs. */
export interface FuPoints {
  readonly fu: number;
  readonly han: number;
  readonly seat: Wind;
  readonly won: 'self-draw' | 'ron';
}

/** One amount to give, and who pays it. */
export interface Paid {
  readonly payer: 'discarder' | 'each' | 'east' | 'others';
  readonly points: number;
}

/** The columns and rows of the chart to memorise. */
export const CHART_FU: readonly number[] = [30, 40, 50];
export const CHART_HAN: readonly number[] = [1, 2, 3, 4];
/** The lowest han of each row below it, where fu no longer count. */
export const CHART_LIMITS: readonly number[] = LIMITS.map(({ han }) => han).reverse();
const LIMIT_HAN = CHART_LIMITS[0]!;

/** What a Ron pays: the amounts of the chart. */
export const ronPoints = (fu: number, han: number, seat: Wind): number =>
  ronPaymentFor(basePoints(fu, han, 0).points, seat).total;

function score({ fu, han, seat, won }: FuPoints): { base: number; limit: Limit | null; payment: Payment } {
  const { points: base, limit } = basePoints(fu, han, 0);
  return { base, limit, payment: (won === 'ron' ? ronPaymentFor : paymentFor)(base, seat) };
}

/** The amounts to answer with: two for a self-draw when not East, otherwise one. */
export function paidFor(hand: FuPoints): Paid[] {
  const { fromDiscarder, fromEast, each } = score(hand).payment;
  if (fromDiscarder !== undefined) return [{ payer: 'discarder', points: fromDiscarder }];
  if (fromEast === undefined) return [{ payer: 'each', points: each }];
  return [
    { payer: 'east', points: fromEast },
    { payer: 'others', points: each },
  ];
}

/** What `explainPayment` needs of a hand known only by its fu and han. */
export const scoreOfPoints = (hand: FuPoints) => ({
  ...score(hand),
  fu: { total: hand.fu },
  han: hand.han,
  yakuman: 0,
});

/** Where in the charts a payment is found, and how to get from there to it. */
export interface ChartPlace {
  /** East has a chart for a Ron only. A self-draw is a share of the other one. */
  readonly east: boolean;
  /** Null in the rows where fu do not count. */
  readonly fu: number | null;
  /** The lowest of its row. */
  readonly han: number;
  /** For the player. None when the amount in the chart is the payment. */
  readonly steps: readonly string[];
}

export function chartPlace(hand: FuPoints): ChartPlace {
  const { fu, han, seat, won } = hand;
  const east = won === 'ron' && seat === 'east';
  const limited = han >= LIMIT_HAN;
  const halved = !limited && !CHART_FU.includes(fu);
  const place = {
    east,
    fu: limited ? null : halved ? fu * 2 : fu,
    han: limited ? CHART_LIMITS.findLast((lowest) => han >= lowest)! : halved ? han - 1 : han,
  };
  const points = ronPoints(place.fu ?? fu, place.han, east ? 'east' : 'south');
  const share = (who: string, exact: number) => `${who}: ${rounded(exact, roundUp(exact))}`;
  return {
    ...place,
    steps: [
      ...(halved ? [`${fu} fu with ${han} han pays like ${place.fu} with ${place.han}: ${points}`] : []),
      ...(won === 'ron'
        ? []
        : seat === 'east'
          ? [share(`Everyone pays half of ${points}`, points / 2)]
          : [share(`East pays half of ${points}`, points / 2), share('Others pay a quarter', points / 4)]),
    ],
  };
}

/** The guide's example of a self-draw. */
export const GUIDE_SELF_DRAW: FuPoints = { fu: 30, han: 3, seat: 'south', won: 'self-draw' };

/**
 * The fewest han a closed hand of these fu can have; null if there is none. A
 * self-draw always has Menzen Tsumo, 20 fu is Pinfu by self-draw, and 25 is
 * Seven Pairs, which is 2 han of its own.
 */
export function fewestHan(fu: number, won: FuPoints['won']): number | null {
  if (fu === 20) return won === 'ron' ? null : 2;
  if (fu === 25) return won === 'ron' ? 2 : 3;
  return 1;
}

const SEATS = Object.keys(WIND_TILES) as Wind[];
const OTHERS = SEATS.filter((seat) => seat !== ROUND_WIND);
const EAST: readonly Wind[] = ['east'];
/** East as often as not, as its payments are different ones. */
const EITHER: readonly Wind[] = [...OTHERS, 'east', 'east', 'east'];
const USUAL = [30, 40];
const ANY_WAY = ['ron', 'self-draw'] as const;

/** What is asked for in a place of the round. */
interface Wanted {
  readonly fu: readonly number[];
  readonly han: readonly number[];
  readonly seats: readonly Wind[];
  readonly won: readonly FuPoints['won'][];
}

/** A round: mostly the usual hands, then each of the other rules. */
const ROUND: readonly Wanted[] = [
  { fu: USUAL, han: CHART_HAN, seats: OTHERS, won: ['ron'] },
  { fu: USUAL, han: CHART_HAN, seats: OTHERS, won: ['ron'] },
  { fu: USUAL, han: CHART_HAN, seats: EAST, won: ['ron'] },
  { fu: USUAL, han: CHART_HAN, seats: OTHERS, won: ['self-draw'] },
  { fu: USUAL, han: CHART_HAN, seats: OTHERS, won: ['self-draw'] },
  { fu: USUAL, han: CHART_HAN, seats: EAST, won: ['self-draw'] },
  { fu: [50], han: CHART_HAN, seats: EITHER, won: ANY_WAY },
  { fu: [20, 25], han: CHART_HAN, seats: EITHER, won: ANY_WAY },
  { fu: [20, 25, 30, 40, 50], han: [5, 6, 7], seats: EITHER, won: ANY_WAY },
  { fu: [20, 25, 30, 40, 50], han: [8, 9, 10, 11, 12, 13], seats: EITHER, won: ANY_WAY },
];

/** The questions of a round, in random order. No two have the same answer for the same reason. */
export function dealFuPoints(random: Random): FuPoints[] {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const dealt = new Map<string, FuPoints>();
  for (const { fu, han, seats, won } of ROUND) {
    for (;;) {
      const hand: FuPoints = { fu: pick(fu), han: pick(han), seat: pick(seats), won: pick(won) };
      const fewest = fewestHan(hand.fu, hand.won);
      const id = [hand.fu, hand.han, hand.seat === 'east', hand.won].join();
      if (fewest === null || hand.han < fewest || dealt.has(id)) continue;
      dealt.set(id, hand);
      break;
    }
  }
  return shuffle([...dealt.values()], random);
}
