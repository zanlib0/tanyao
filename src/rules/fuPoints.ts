/** The fu drill's third set: fu and han, and the payment they make. */
import {
  basePoints,
  capital,
  FREE_DOUBLINGS,
  fuShares,
  LIMITS,
  paymentFor,
  ronPaymentFor,
  shareCount,
  withComma,
  type Limit,
  type Payment,
} from './fu';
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

/** The han that are doubled for: from the first limit on, fu no longer count. */
const COUNTED_HAN: readonly number[] = [1, 2, 3, 4];
/** The lowest han of each limit, lowest first. */
const LIMIT_STARTS: readonly number[] = LIMITS.map(({ han }) => han).reverse();
export const LIMIT_HAN = LIMIT_STARTS[0]!;

function score({ fu, han, seat, won }: FuPoints): { share: number; limit: Limit | null; payment: Payment } {
  const { points: share, limit } = basePoints(fu, han, 0);
  return { share, limit, payment: (won === 'ron' ? ronPaymentFor : paymentFor)(share, seat) };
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

/** A step of the method: what is done, and the sums it gives. */
export interface MethodStep {
  readonly name: string;
  readonly lines: readonly string[];
}

/** `60, 120`: `from` doubled, and again, `times` times in all. */
const doublings = (from: number, times: number) =>
  Array.from({ length: times }, (_, index) => withComma(from * 2 ** (index + 1))).join(', ');

/**
 * From fu to what each player pays: the fu doubled into one share, the shares
 * collected, and each payment rounded up, if any needs it. From the first limit
 * the share is the limit's, and fu play no part.
 */
export function shareMethod(hand: FuPoints): MethodStep[] {
  const { fu, han, seat, won } = hand;
  const { share, limit, payment } = score(hand);
  const toShare: MethodStep[] =
    han >= LIMIT_HAN
      ? [
          {
            name: `From ${LIMIT_HAN} han, ignore fu`,
            lines: [`${capital(limit!)} (${han} han), one share is ${withComma(share)}`],
          },
        ]
      : [
          { name: 'Start with the fu', lines: [String(fu)] },
          { name: 'Double twice for free', lines: [doublings(fu, FREE_DOUBLINGS)] },
          {
            name: 'Double once per han',
            lines: [
              doublings(fu * 2 ** FREE_DOUBLINGS, han) +
                (limit ? `, capped at ${withComma(share)} (${limit})` : ' (one share)'),
            ],
          },
        ];

  const shares = fuShares(seat, won === 'self-draw');
  // By tsumo each pays what they owe, so those counts are what is owed by ron too.
  const { fromEast, each } = fuShares(seat, true);
  const owed =
    fromEast === undefined
      ? `Others owe East ${shareCount(each)} each`
      : `East owes ${shareCount(fromEast)}, others ${each} each`;
  /** Who pays: how many shares, and what is handed over for them. */
  const payers: readonly { who: string; count: number; paid: number }[] =
    shares.fromDiscarder !== undefined
      ? [
          {
            who: `Discarder pays all ${shareCount(shares.fromDiscarder)}`,
            count: shares.fromDiscarder,
            paid: payment.fromDiscarder!,
          },
        ]
      : shares.fromEast === undefined
        ? [{ who: `Others pay ${shareCount(shares.each)} each`, count: shares.each, paid: payment.each }]
        : [
            { who: `East pays ${shareCount(shares.fromEast)}`, count: shares.fromEast, paid: payment.fromEast! },
            { who: `Others pay ${shareCount(shares.each)} each`, count: shares.each, paid: payment.each },
          ];
  const rounding = payers.some(({ count, paid }) => count * share !== paid);
  const [first, second] = payers.map(({ paid }) => withComma(paid));
  return [
    ...toShare,
    {
      name: 'Collect the shares',
      lines: [
        ...(won === 'ron' ? [owed] : []),
        ...payers.map(({ who, count }) => `${who}: ${withComma(count * share)}`),
      ],
    },
    ...(rounding
      ? [
          {
            name: 'Round up to the next 100',
            lines:
              won === 'ron'
                ? [`Discarder pays ${first}`]
                : second === undefined
                  ? [`Others pay ${first} each`]
                  : [`East pays ${first}`, `Others pay ${second} each`],
          },
        ]
      : []),
  ];
}

/**
 * The fewest han a hand of these fu can have; null if there is none. A closed
 * self-draw always has Menzen Tsumo, 20 fu is Pinfu by self-draw, and 25 is
 * Seven Pairs, which is 2 han of its own. An open hand has at least 30 fu.
 */
export function fewestHan(fu: number, won: FuPoints['won']): number | null {
  if (fu === 20) return won === 'ron' ? null : 2;
  if (fu === 25) return won === 'ron' ? 2 : 3;
  return 1;
}

/** What the guide's payments can be tried with. More fu take a Kan or two and are rare. */
const TRIED_FU: readonly number[] = [20, 25, 30, 40, 50, 60, 70];
/** The lowest han of each size of share. */
const TRIED_HAN: readonly number[] = [...COUNTED_HAN, ...LIMIT_STARTS];

const canBe = (fu: number, han: number, won: FuPoints['won']): boolean => {
  const fewest = fewestHan(fu, won);
  return fewest !== null && han >= fewest;
};

/** The fu a hand of `han` can have. None from 5 han, where they play no part. */
export const fuChoices = ({ han, won }: Pick<FuPoints, 'han' | 'won'>): number[] =>
  han >= LIMIT_HAN ? [] : TRIED_FU.filter((fu) => canBe(fu, han, won));

/** The han a hand can have: any from 5 han, otherwise those its fu allow. */
export const hanChoices = ({ fu, han, won }: Pick<FuPoints, 'fu' | 'han' | 'won'>): number[] =>
  TRIED_HAN.filter((other) => han >= LIMIT_HAN || canBe(fu, other, won));

/** The same hand, but with 30 fu if its own cannot go with its han or the way it is won. */
export const possibleHand = (hand: FuPoints): FuPoints =>
  hand.han >= LIMIT_HAN || canBe(hand.fu, hand.han, hand.won) ? hand : { ...hand, fu: 30 };

/** Worked examples contrasting a near-mangan hand with one that reaches the cap. */
export const POINTS_EXAMPLES: { readonly nearMangan: FuPoints; readonly manganCap: FuPoints } = {
  nearMangan: { fu: 30, han: 4, seat: 'south', won: 'ron' },
  manganCap: { fu: 40, han: 4, seat: 'south', won: 'ron' },
};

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
  { fu: USUAL, han: COUNTED_HAN, seats: OTHERS, won: ['ron'] },
  { fu: USUAL, han: COUNTED_HAN, seats: OTHERS, won: ['ron'] },
  { fu: USUAL, han: COUNTED_HAN, seats: EAST, won: ['ron'] },
  { fu: USUAL, han: COUNTED_HAN, seats: OTHERS, won: ['self-draw'] },
  { fu: USUAL, han: COUNTED_HAN, seats: OTHERS, won: ['self-draw'] },
  { fu: USUAL, han: COUNTED_HAN, seats: EAST, won: ['self-draw'] },
  { fu: [50], han: COUNTED_HAN, seats: EITHER, won: ANY_WAY },
  { fu: [20, 25], han: COUNTED_HAN, seats: EITHER, won: ANY_WAY },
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
