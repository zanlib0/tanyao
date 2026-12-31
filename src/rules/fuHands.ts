/** The fu drill's whole hands: winning hands, open and closed, with one right total, and how each adds up. */
import { calledTiles, waitOf, winReadings, type Call, type HandKinds, type WinReading } from './analysis';
import { countFu, meldLine, type Fu, type FuLine } from './fu';
import { fuOfPiece, type FuPiece } from './fuDrill';
import { getLevel, ROUND_WIND } from './levels';
import { shuffle, type Random } from './random';
import { groupTiles } from './round';
import { scoreHand, YAKU_RULES, type Score } from './scoring';
import type { Opponent } from './tablePlay';
import {
  ALL_KINDS,
  COPIES_PER_KIND,
  DRAGON_KINDS,
  rankOf,
  sortKinds,
  SUITED_KINDS,
  isTerminalOrHonour,
  WIND_TILES,
  type Tile,
  type TileKind,
  type Wind,
} from './tiles';

/** A group made with another player's discard, tile by tile. */
export interface FuCall {
  readonly type: Call['type'];
  /** Who discarded the tile taken. A Chii is always from the left. */
  readonly from: Opponent;
  /** The tile taken. */
  readonly called: Tile;
  /** The tiles that were in the hand. */
  readonly own: readonly Tile[];
  /** The fourth tile of an added Kan. */
  readonly added?: Tile;
}

/** A winning hand as it lies at the table. Without a call it is closed and in Riichi. */
export interface FuHand {
  /** Sorted, without the winning tile, the Kans and the called groups. */
  readonly concealed: readonly Tile[];
  readonly winning: Tile;
  /** The closed Kans. */
  readonly kans: readonly (readonly Tile[])[];
  readonly calls: readonly FuCall[];
  readonly won: 'self-draw' | 'ron';
  readonly seat: Wind;
}

/** A called group before its tiles are numbered. */
export interface FuCallKinds extends Call {
  readonly from: Opponent;
  /** Which tile of a Chii was taken; left out, the lowest. */
  readonly taken?: TileKind;
}

export interface FuHandLine {
  /** 0 for a part that adds nothing. */
  readonly fu: number;
  /** For the player, as is `details`. */
  readonly reason: string;
  /** Why it is worth that. */
  readonly details: readonly string[];
}

export interface FuHandCount extends Pick<Fu, 'sum' | 'total'> {
  /** Every part of the hand. */
  readonly lines: readonly FuHandLine[];
  readonly winningTile: Tile;
  /** As in `Win`. */
  readonly groups: readonly (readonly Tile[])[];
  readonly score: Score;
}

const LEVEL = getLevel('riichi');

/** Numbers the tiles of a hand. The concealed ones are given without the winning tile. */
export function layFuHand(
  concealed: readonly TileKind[],
  winning: TileKind,
  kans: readonly TileKind[],
  won: FuHand['won'],
  seat: Wind,
  calls: readonly FuCallKinds[] = [],
): FuHand {
  let id = 0;
  const lay = (kind: TileKind): Tile => ({ id: id++, kind });
  return {
    concealed: sortKinds(concealed).map(lay),
    winning: lay(winning),
    kans: sortKinds(kans).map((kind) => [kind, kind, kind, kind].map(lay)),
    calls: calls.map(({ type, tile, from, taken = tile }): FuCall => {
      const group = calledTiles([{ type, tile }]);
      group.splice(group.indexOf(taken), 1);
      const added = type === 'added-kan' ? group.pop()! : undefined;
      return {
        type,
        from,
        called: lay(taken),
        own: group.map(lay),
        ...(added && { added: lay(added) }),
      };
    }),
    won,
    seat,
  };
}

/** Every tile of a called group, the one taken first. */
export const tilesOfCall = ({ called, own, added }: FuCall): Tile[] => [
  called,
  ...own,
  ...(added ? [added] : []),
];

function waitLineOf(win: Extract<WinReading, { shape: 'standard' }>, winning: TileKind): FuHandLine {
  const pair = win.completes === 'pair';
  if (waitOf(win, winning) === 'triplet') {
    return { fu: 0, reason: 'Two-pair wait', details: ['Two tile kinds complete either pair'] };
  }
  const all = pair ? [win.pair, win.pair] : win.melds[win.completes as number]!.tiles;
  const tiles = all.filter((_, index) => index !== all.indexOf(winning));
  const { fu, reason, working } = fuOfPiece({ type: 'wait', tiles, winning });
  return { fu, reason, details: working ? [working] : [] };
}

/** What each part of a reading adds, in the WWPT scan order taught on `/fu`. */
function linesOf(win: WinReading, counted: readonly FuLine[], hand: FuHand): FuHandLine[] {
  const winning = hand.winning.kind;
  if (win.shape !== 'standard') return [{ ...counted[0]!, details: ['Fixed, not rounded'] }];
  if (counted.length === 1) {
    const why =
      hand.won === 'self-draw'
        ? 'The +2 tsumo bonus is waived so Pinfu stays no-fu'
        : '20 base + 10 closed ron = 30';
    return [
      {
        ...counted[0]!,
        details: ['Four sequences, a worthless pair, and a two-sided wait', why],
      },
    ];
  }

  const melds = win.melds.flatMap((meld, index): FuHandLine[] => {
    if (meld.type === 'sequence') return [];
    const completed = win.completes === index;
    const byRon = completed && hand.won === 'ron';
    const piece: FuPiece = {
      type: meld.type,
      tiles: completed ? meld.tiles.slice(1) : meld.tiles,
      ...(completed && { winning }),
      ...(meld.open && { open: true }),
      won: hand.won,
    };
    const { fu, reason, working } = fuOfPiece(piece);
    const details = [byRon && reason, working].filter((detail) => typeof detail === 'string');
    return [{ fu, reason: meldLine(meld, !byRon)!.reason, details }];
  });
  const pair = fuOfPiece({ type: 'pair', tiles: [win.pair, win.pair], seat: hand.seat });
  const openRon = hand.won === 'ron' && hand.calls.length > 0;
  // With nothing but the base, an open ron is raised to the 30-fu floor.
  const floor = openRon && counted.length === 2 && counted[1]!.reason.startsWith('Open Ron');
  const winLine: FuHandLine =
    hand.won === 'self-draw'
      ? { fu: counted[1]!.fu, reason: 'Tsumo', details: [] }
      : openRon
        ? { fu: 0, reason: 'Open ron', details: ['Only a closed ron adds 10'] }
        : { fu: counted[1]!.fu, reason: 'Closed ron', details: [] };
  return [
    { fu: counted[0]!.fu, reason: counted[0]!.reason, details: [] },
    winLine,
    waitLineOf(win, winning),
    pair.fu > 0
      ? { fu: pair.fu, reason: pair.reason, details: pair.working ? [pair.working] : [] }
      : { fu: 0, reason: 'Pair', details: pair.working ? [pair.working] : [] },
    ...melds,
    ...(win.melds.some(({ type }) => type === 'sequence')
      ? [{ fu: 0, reason: 'Sequences', details: [] }]
      : []),
    ...(floor
      ? [
          {
            fu: counted[1]!.fu,
            reason: '30-fu floor',
            details: ['Only Pinfu tsumo can be 20; every other standard hand is at least 30'],
          },
        ]
      : []),
  ];
}

/**
 * The fu of a hand. Null unless there is one way to count them: the hand is not
 * complete, is open without a yaku, is a yakuman, or can be read in two ways that
 * add up differently.
 */
export function countFuHand(hand: FuHand): FuHandCount | null {
  const winningTile = hand.winning;
  const winning = winningTile.kind;
  const kinds: HandKinds = {
    concealed: [...hand.concealed, winningTile].map(({ kind }) => kind),
    kans: hand.kans.map((kan) => kan[0]!.kind),
    calls: hand.calls.map((call) => ({
      type: call.type,
      tile: sortKinds(tilesOfCall(call).map(({ kind }) => kind))[0]!,
    })),
  };
  const open = hand.calls.length > 0;
  const context = { selfDrawn: hand.won === 'self-draw', riichi: !open, seat: hand.seat };
  const score = scoreHand(kinds, winning, context, LEVEL);
  // The limit is also reached by 13 han of ordinary yaku.
  if (!score || score.yaku.length === 0 || score.limit === 'yakuman') return null;

  const held = [...hand.concealed, winningTile, ...hand.kans.flat()];
  const tiles = [...held, ...hand.calls.flatMap(tilesOfCall)];
  const count = (win: WinReading) => {
    const input = { win, tiles: tiles.map(({ kind }) => kind), winningTile: winning, context };
    const { lines, sum, total } = countFu(win, winning, context, Boolean(YAKU_RULES.pinfu!.check(input)));
    return { lines: linesOf(win, lines, hand), sum, total };
  };
  const counted = count(score.reading);
  // Even with the same total, a player could look for a line that is not listed.
  const added = ({ lines }: { lines: readonly FuHandLine[] }) =>
    lines.flatMap(({ fu, reason }) => (fu > 0 ? [`${fu} ${reason}`] : [])).sort().join();
  const same = winReadings(kinds, winning, LEVEL).every((win) => added(count(win)) === added(counted));
  if (!same) return null;
  return { ...counted, winningTile, groups: groupsOf(score.reading, held, hand), score };
}

/** The groups of the hand, each called one made of the very tiles that were called. */
function groupsOf(reading: WinReading, held: readonly Tile[], hand: FuHand): Tile[][] {
  if (reading.shape !== 'standard' || hand.calls.length === 0) {
    return groupTiles(reading, held, hand.winning).groups;
  }
  // The winning tile never completes a called group or a Kan, so its group comes after them.
  const completes = reading.completes === 'pair' ? 'pair' : reading.completes - hand.calls.length;
  const melds = reading.melds.filter((meld) => !meld.open);
  const { groups } = groupTiles({ ...reading, melds, completes }, held, hand.winning);
  // Closed Kans come first in a reading, then the called groups.
  groups.splice(hand.kans.length, 0, ...hand.calls.map(tilesOfCall));
  return groups;
}

const SEATS = Object.keys(WIND_TILES) as Wind[];

/** What is asked for in a place of the round. */
interface Wanted {
  readonly shape: 'pinfu' | 'seven-pairs' | 'melds';
  readonly open?: boolean;
  /** Open with nothing but sequences and nothing to add: 30 all the same. */
  readonly bare?: boolean;
  readonly won?: FuHand['won'];
  readonly total: (total: number) => boolean;
  /** How often a meld that is not a sequence is a Kan. */
  readonly kans?: number;
}

const exactly = (wanted: number) => (total: number) => total === wanted;
const atLeast = (wanted: number) => (total: number) => total >= wanted;

/**
 * A round, four of its hands open. Half of it is 30 or 40, the usual totals of a
 * real table, so that guessing those gets no more than half of it right.
 */
function roundOf(random: Random): Wanted[] {
  // Of the three big hands, one is closed and two are open.
  const closed = Math.floor(random() * 3);
  const bare = random() < 0.7;
  const bareWon = random() < 0.7 ? 'ron' : 'self-draw';
  return [
    { shape: 'pinfu', won: 'self-draw', total: exactly(20) },
    { shape: 'pinfu', won: 'ron', total: exactly(30) },
    { shape: 'seven-pairs', total: exactly(25) },
    // One Kan of 2 to 8 still fits in a 40, so that a Kan does not always mean 50 or more.
    { shape: 'melds', won: 'self-draw', total: exactly(random() < 0.5 ? 30 : 40), kans: 0.4 },
    { shape: 'melds', won: 'ron', total: exactly(40) },
    { shape: 'melds', open: true, total: exactly(30), ...(bare && { bare, won: bareWon }) },
    { shape: 'melds', open: true, total: exactly(40), kans: 0.4 },
    ...[exactly(50), exactly(60), atLeast(70)].map(
      (total, index): Wanted => ({
        shape: 'melds',
        open: index !== closed,
        total,
        // Without Kans, few open hands come to this much.
        ...(index !== closed && { kans: 0.5 }),
      }),
    ),
  ];
}

/**
 * Whether the groups apart from an open hand lie in one row on a phone: two do,
 * and three if none of them is four tiles long.
 */
function fitsApart(kans: number, calls: readonly Call[]): boolean {
  const apart = kans + calls.length;
  return calls.length === 0 || apart < 3 || (apart === 3 && kans === 0 && calls.every(({ type }) => type !== 'kan'));
}

/** A hand put together at random. It may break any rule but its shape. */
function proposeHand(
  { shape, open = false, bare = false, won, kans: kanShare = 0.15 }: Wanted,
  random: Random,
): FuHand | null {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const seat = pick(SEATS);
  const valued = [...DRAGON_KINDS, WIND_TILES[seat], WIND_TILES[ROUND_WIND]];
  // Few hands put together at random have a yaku, so an open one is aimed at one.
  const aim = bare ? 'simples' : open ? pick(['valued', 'valued', 'simples', 'any', 'any'] as const) : 'any';
  const fits = (kind: TileKind) => aim !== 'simples' || !isTerminalOrHonour(kind);
  const kinds = ALL_KINDS.filter(fits);
  const lows = SUITED_KINDS.filter(
    (kind) => rankOf(kind) <= 7 && (aim !== 'simples' || (rankOf(kind) >= 2 && rankOf(kind) <= 6)),
  );
  const kans: TileKind[] = [];
  const calls: FuCallKinds[] = [];
  let concealed: TileKind[] = [];
  /** The tiles that would be waited for at the edge of a sequence in hand. */
  const edges: TileKind[] = [];
  const from = (): Opponent => pick(['left', 'across', 'right']);
  if (shape === 'seven-pairs') {
    concealed = shuffle(ALL_KINDS, random).slice(0, 7).flatMap((kind) => [kind, kind]);
  } else {
    // At least this group of an open hand is called.
    const surelyCalled = open ? Math.floor(random() * 4) : -1;
    for (let meld = 0; meld < 4; meld++) {
      const called = meld === surelyCalled || (open && random() < 0.25);
      const roll = shape === 'pinfu' || bare ? 0 : random();
      // The group that is to be a yaku is a triplet or Kan.
      const yaku = aim === 'valued' && meld === 0;
      if (roll < 0.5 && !yaku) {
        const low = pick(lows);
        const at = ALL_KINDS.indexOf(low);
        const run = ALL_KINDS.slice(at, at + 3);
        if (called) calls.push({ type: 'chii', tile: low, from: 'left', taken: pick(run) });
        else {
          concealed.push(...run);
          if (rankOf(low) === 1) edges.push(run[2]!);
          if (rankOf(low) === 7) edges.push(run[0]!);
        }
      } else {
        const kind = pick(yaku ? valued : kinds);
        const kan = random() < kanShare;
        if (called) {
          const type = !kan ? 'pon' : random() < 0.5 ? 'kan' : 'added-kan';
          calls.push({ type, tile: kind, from: from() });
        } else if (kan) kans.push(kind);
        else concealed.push(kind, kind, kind);
      }
    }
    // Pairs that add fu are rarer among all kinds than they are worth practising.
    const pair = pick(shape === 'melds' && !bare && random() < 0.3 ? valued.filter(fits) : kinds);
    // None fits a hand of simples.
    if (!pair) return null;
    concealed.push(pair, pair);
  }
  if (!fitsApart(kans.length, calls)) return null;
  const all = [
    ...concealed,
    ...calledTiles(calls),
    ...kans.flatMap((kind) => [kind, kind, kind, kind]),
  ];
  if (all.some((kind) => all.filter((other) => other === kind).length > COPIES_PER_KIND)) return null;
  const mixed = shuffle(concealed, random);
  // Few open hands wait at an edge by chance, so it is now and then made to.
  if (edges.length > 0 && random() < 0.1) {
    const at = mixed.indexOf(pick(edges));
    [mixed[0], mixed[at]] = [mixed[at]!, mixed[0]!];
  }
  const [winning, ...rest] = mixed;
  return layFuHand(rest, winning!, kans, won ?? pick(['self-draw', 'ron']), seat, calls);
}

/** What an open hand with nothing to add comes to: the base and the self-draw, or the floor. */
const bareSum = ({ won }: FuHand) => (won === 'ron' ? 30 : 22);

/** Whether three open hands come one after another. */
const inBlock = (hands: readonly FuHand[]) =>
  hands.some((_, at) => hands.slice(at, at + 3).filter((hand) => hand.calls.length > 0).length === 3);

/** The hands of a round, in random order, the open ones among the closed. */
export function dealFuHands(random: Random): FuHand[] {
  const deal = (wanted: Wanted): FuHand => {
    for (;;) {
      const hand = proposeHand(wanted, random);
      const counted = hand && countFuHand(hand);
      if (counted && wanted.total(counted.total) && (!wanted.bare || counted.sum === bareSum(hand))) return hand;
    }
  };
  const hands = roundOf(random).map(deal);
  for (;;) {
    const mixed = shuffle(hands, random);
    if (!inBlock(mixed)) return mixed;
  }
}
