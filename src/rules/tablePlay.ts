/** What a hand at a real table needs beyond what the app plays: the Baby sheet's rules. */
import { usefulKinds } from './distance';
import { basePoints, paymentFor, type Payment } from './fu';
import { getLevel, ROUND_WIND } from './levels';
import { parseTiles } from './notation';
import { WIND_TILES, type TileKind, type Wind } from './tiles';

export const STARTING_POINTS = 25000;

/** The point sticks of a set, smallest first. */
export const POINT_STICKS = [100, 1000, 5000, 10000] as const;

export type PointStick = (typeof POINT_STICKS)[number];

/** The stick put down with Riichi. */
export const RIICHI_STICK: PointStick = 1000;

/** How many discards make a row. */
export const DISCARD_ROW = 6;

/** A player's discards, and which of them was the Riichi discard. */
export const DISCARDS_EXAMPLE = { tiles: '1m9p1s9m2p8s1p7m3s', riichi: 7 };

/** A ready hand, group by group, and what completes it. */
export const READY_EXAMPLE = '345p 222s 78s 99p';

export const readyExampleWaits = (): TileKind[] =>
  usefulKinds({ concealed: parseTiles(READY_EXAMPLE.replaceAll(' ', '')) }, getLevel('baby'));

/** Another player, as seen from your seat. Play passes to your right. */
export type Opponent = 'left' | 'across' | 'right';

/** Which tile of a called group lies sideways, saying who it was taken from. */
export const CALLED_AT: Readonly<Record<Opponent, number>> = { left: 0, across: 1, right: 2 };

/** The same in a group of `size`: from the right it is always the last tile. */
export const calledAt = (from: Opponent, size: number): number =>
  from === 'right' ? size - 1 : CALLED_AT[from];

/** A Pon and a Chii: the tile taken, and the two from the hand. */
export const CALL_EXAMPLES: Readonly<Record<'pon' | 'chii', { called: TileKind; own: string }>> = {
  pon: { called: '5p', own: '55p' },
  chii: { called: '4s', own: '23s' },
};

/** The same open hand with two different called groups: only one can win. */
export const OPEN_HAND_EXAMPLES = { concealed: '456p 678s 234s 55p', none: '999m', simple: '222m' };

/**
 * A ready hand in furiten: one of its waits is among its own discards. The other
 * is among the tiles that could be discarded too.
 */
export const FURITEN_EXAMPLE = {
  hand: '234m 567p 456p 88m 67s',
  discards: '9m1p5s9s7z',
  others: '8s',
} as const;

/** Four of a tile in the hand after a draw, and the rest of it: before and after the closed Kan. */
export const CLOSED_KAN_EXAMPLE = {
  before: '234m 567p 88p 45s 7777z',
  replacement: '3s',
} as const;

/**
 * One Kan of each kind: the closed one, then the tile taken or added and those it
 * joins. The added Kan's fourth tile goes on a Pon.
 */
export const KAN_KIND_EXAMPLES = {
  closed: '7777s',
  open: { called: '6p', own: '666p' },
  added: { called: '6z', own: '66z', fourth: '6z' },
} as const;

/** A ready hand with no yaku of its own, and the Pon another player adds a wait of it to. */
export const ROB_KAN_EXAMPLE = {
  hand: '123m 789m 999p 22z 45s',
  group: { called: '3s', own: '33s' },
  added: '3s',
} as const;

/** Ready hands after Riichi, each drawing the fourth of a tile it holds three of. */
export const RIICHI_KAN_EXAMPLES = {
  allowed: { hand: '222m 456p 789s 34s 55p', drawn: '2m' },
  refused: { hand: '3334m 567p 789s 222z', drawn: '3m' },
} as const;

/** What the players who are not ready pay, all together, to those who are. */
const DRAW_POOL = 3000;

/** What a draw pays among four players, `ready` of them ready. */
export function drawPayments(ready: number): { gets: number; pays: number } {
  if (ready === 0 || ready === 4) return { gets: 0, pays: 0 };
  return { gets: DRAW_POOL / ready, pays: DRAW_POOL / (4 - ready) };
}

/** The seats in turn order, each to the right of the one before. */
export const SEATS = Object.keys(WIND_TILES) as readonly Wind[];

/** The stacks each player builds, two tiles high. The four sides make the wall. */
export const SIDE_STACKS = 17;
export const STACK_TILES = 2;
export const DEAD_WALL_STACKS = 7;
/** Which stack of the dead wall, counted from the break, shows the dora indicator. */
export const INDICATOR_STACK = 3;

/** The dice of the break shown first: they pick a side other than East's. */
export const BREAK_EXAMPLE_DICE = [4, 6] as const;

/** Whose side of the wall a dice total picks: East's own is 1, and the count goes to the right. */
export const sideOfRoll = (roll: number): Wind => SEATS[(roll - 1) % SEATS.length]!;

/** The numbers said at a side when counting a dice total round the table. */
export const sideCounts = (seat: Wind, roll: number): number[] =>
  Array.from({ length: roll }, (_, at) => at + 1).filter((count) => sideOfRoll(count) === seat);

/** A stack of the wall: whose side, and where from that player's right, counting from 1. */
export interface WallStack {
  readonly side: Wind;
  readonly fromRight: number;
}

/** The sides as met going clockwise, which along each is from its right end to its left. */
const CLOCKWISE: readonly Wind[] = ['east', 'north', 'west', 'south'];

function clockwiseFrom({ side, fromRight }: WallStack, steps: number): WallStack {
  const all = CLOCKWISE.length * SIDE_STACKS;
  const at = (CLOCKWISE.indexOf(side) * SIDE_STACKS + fromRight - 1 + steps + all) % all;
  return { side: CLOCKWISE[Math.floor(at / SIDE_STACKS)]!, fromRight: (at % SIDE_STACKS) + 1 };
}

/** `count` stacks in the order they are dealt, `first` included. */
export const stacksFrom = (first: WallStack, count: number): WallStack[] =>
  Array.from({ length: count }, (_, at) => clockwiseFrom(first, at));

/**
 * The wall broken on a dice total: as many stacks are counted on the side it picks
 * as it shows. The deal starts past them, and the dead wall is the last of them,
 * nearest the break first.
 */
export function breakWall(roll: number): { side: Wind; dealFrom: WallStack; dead: readonly WallStack[] } {
  const last: WallStack = { side: sideOfRoll(roll), fromRight: roll };
  return {
    side: last.side,
    dealFrom: clockwiseFrom(last, 1),
    dead: Array.from({ length: DEAD_WALL_STACKS }, (_, at) => clockwiseFrom(last, -at)),
  };
}

/** How many times each takes four tiles before taking single ones. */
export const DEAL_ROUNDS = 3;
export const DEAL_TAKE = 4;

/** Who gets each tile of the deal, in the order they leave the wall: top before bottom. */
export function dealOrder(): Wind[] {
  const rounds = Array.from({ length: DEAL_ROUNDS }, () =>
    SEATS.flatMap((seat) => Array.from({ length: DEAL_TAKE }, () => seat)),
  ).flat();
  // Then one each, and one more for East.
  return [...rounds, ...SEATS, 'east'];
}

/** The han a triplet of a wind is worth to a seat, as seat wind and as round wind. */
export const windHan = (wind: TileKind, seat: Wind): number =>
  Number(wind === WIND_TILES[seat]) + Number(wind === WIND_TILES[ROUND_WIND]);

/** Wind triplets as three seats see them. */
export const WIND_TRIPLET_EXAMPLES: readonly { readonly seat: Wind; readonly winds: readonly TileKind[] }[] = [
  { seat: 'south', winds: ['2z', '1z', '3z'] },
  { seat: 'east', winds: ['1z'] },
];

/** A ready hand that can win with Pinfu. */
export const PINFU_EXAMPLE = '234m 567m 345p 67s 22p';

/** The rounds of a game, by their round wind. */
export const GAME_ROUNDS: readonly Wind[] = ['east', 'south'];

/** The hand whose payments show what East is paid and pays. */
export const DEALER_EXAMPLE = { fu: 30, han: 3 } as const;

/** What each counter adds to the next win. */
export const COUNTER_POINTS = 300;

/** How many counters lie on the table in the example. */
export const COUNTERS_EXAMPLE = 2;

/** The counters the guide's payments can be tried with. There can be more. */
export const COUNTER_CHOICES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A win's payment with counters: by self-draw the other three share them. */
export function withCounters(payment: Payment, counters: number): Payment {
  const extra = counters * COUNTER_POINTS;
  const total = payment.total + extra;
  if (payment.fromDiscarder !== undefined) {
    return { ...payment, fromDiscarder: payment.fromDiscarder + extra, total };
  }
  const share = extra / 3;
  return {
    each: payment.each + share,
    ...(payment.fromEast !== undefined && { fromEast: payment.fromEast + share }),
    total,
  };
}

/**
 * What a hand leads to. `winners` are the seats that won it, none after a draw,
 * when `eastReady` says whether East's hand was ready.
 */
export function afterHand(
  winners: readonly Wind[],
  eastReady = false,
): { eastStays: boolean; counters: 'add' | 'clear' } {
  const draw = winners.length === 0;
  const eastStays = draw ? eastReady : winners.includes('east');
  return { eastStays, counters: draw || eastStays ? 'add' : 'clear' };
}

/** A player's new wind when the deal passes: South becomes East, and so on round. */
export const windAfterPass = (seat: Wind): Wind =>
  SEATS[(SEATS.indexOf(seat) + SEATS.length - 1) % SEATS.length]!;

/** Tiles that must be left to draw for Riichi: one more turn for everyone. */
export const RIICHI_TILES_LEFT = SEATS.length;

const MANGAN_HAN = 5;
export const MANGAN_SHARE = basePoints(0, MANGAN_HAN, 0).points;

/** What a wrong win costs the player in `seat`: a mangan by self-draw, the other way about. */
export const wrongWinPayment = (seat: Wind): Payment =>
  paymentFor(MANGAN_SHARE, seat);
