/** The fu drill's whole hands: closed winning hands with one right total, and how each adds up. */
import { waitOf, winReadings, type WinReading } from './analysis';
import { countFu, meldLine, type Fu, type FuLine } from './fu';
import { fuOfPiece, type FuPiece } from './fuDrill';
import { getLevel, ROUND_WIND } from './levels';
import { shuffle, type Random } from './random';
import { groupTiles } from './round';
import { scoreHand, YAKU_RULES, type Score } from './scoring';
import {
  ALL_KINDS,
  COPIES_PER_KIND,
  DRAGON_KINDS,
  rankOf,
  sortKinds,
  SUITED_KINDS,
  WIND_TILES,
  type Tile,
  type TileKind,
  type Wind,
} from './tiles';

/** A winning hand as it lies at the table. It is closed and in Riichi. */
export interface FuHand {
  /** Sorted, without the winning tile and the Kans. */
  readonly concealed: readonly Tile[];
  readonly winning: Tile;
  readonly kans: readonly (readonly Tile[])[];
  readonly won: 'self-draw' | 'ron';
  readonly seat: Wind;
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
): FuHand {
  let id = 0;
  const lay = (kind: TileKind): Tile => ({ id: id++, kind });
  return {
    concealed: sortKinds(concealed).map(lay),
    winning: lay(winning),
    kans: sortKinds(kans).map((kind) => [kind, kind, kind, kind].map(lay)),
    won,
    seat,
  };
}

function waitLineOf(win: Extract<WinReading, { shape: 'standard' }>, winning: TileKind): FuHandLine {
  const pair = win.completes === 'pair';
  if (waitOf(win, winning) === 'triplet') {
    return { fu: 0, reason: 'Wait on two pairs', details: [] };
  }
  const all = pair ? [win.pair, win.pair] : win.melds[win.completes as number]!.tiles;
  const tiles = all.filter((_, index) => index !== all.indexOf(winning));
  const { fu, reason } = fuOfPiece({ type: 'wait', tiles, winning });
  const why = {
    single: 'The winning tile completes the pair',
    closed: 'The winning tile is in the middle',
    edge: `Only a ${rankOf(winning)} completes ${tiles.map(rankOf).join('-')}`,
    open: null,
  }[waitOf(win, winning) as 'single' | 'closed' | 'edge' | 'open'];
  return { fu, reason, details: why ? [why] : [] };
}

/** What each part of a reading adds, in the order the guide teaches. */
function linesOf(win: WinReading, counted: readonly FuLine[], hand: FuHand): FuHandLine[] {
  const winning = hand.winning.kind;
  if (win.shape !== 'standard') return [{ ...counted[0]!, details: ['Fixed, and not rounded'] }];
  if (counted.length === 1) {
    return [
      {
        ...counted[0]!,
        details: ['Fixed: four sequences, a two-sided wait, and a pair that adds nothing'],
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
      won: hand.won,
    };
    const { fu, reason, working } = fuOfPiece(piece);
    const details = [byRon && reason, working].filter((detail) => typeof detail === 'string');
    return [{ fu, reason: meldLine(meld, !byRon)!.reason, details }];
  });
  const pair = fuOfPiece({ type: 'pair', tiles: [win.pair, win.pair], seat: hand.seat });
  return [
    ...counted.slice(0, 2).map(({ fu, reason }) => ({ fu, reason, details: [] })),
    ...melds,
    ...(win.melds.some(({ type }) => type === 'sequence')
      ? [{ fu: 0, reason: 'Sequences', details: [] }]
      : []),
    pair.fu > 0
      ? { fu: pair.fu, reason: pair.reason, details: [] }
      : { fu: 0, reason: 'Pair', details: [pair.reason] },
    waitLineOf(win, winning),
  ];
}

/**
 * The fu of a hand. Null unless there is one way to count them: the hand is not
 * complete, is a yakuman, or can be read in two ways that add up differently.
 */
export function countFuHand(hand: FuHand): FuHandCount | null {
  const winningTile = hand.winning;
  const winning = winningTile.kind;
  const kinds = {
    concealed: [...hand.concealed, winningTile].map(({ kind }) => kind),
    kans: hand.kans.map((kan) => kan[0]!.kind),
  };
  const context = { selfDrawn: hand.won === 'self-draw', riichi: true, seat: hand.seat };
  const score = scoreHand(kinds, winning, context, LEVEL);
  // The limit is also reached by 13 han of ordinary yaku.
  if (!score || score.limit === 'yakuman') return null;

  const tiles = [...hand.concealed, winningTile, ...hand.kans.flat()];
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
  return { ...counted, winningTile, groups: groupTiles(score.reading, tiles, winningTile).groups, score };
}

const SEATS = Object.keys(WIND_TILES) as Wind[];

/** What is asked for in a place of the round. */
interface Wanted {
  readonly shape: 'pinfu' | 'seven-pairs' | 'melds';
  readonly won?: FuHand['won'];
  readonly total: (total: number) => boolean;
  /** How often a meld is a Kan. */
  readonly kans?: number;
}

const exactly = (wanted: number) => (total: number) => total === wanted;

/**
 * A round. Half of it is 30 or 40, the usual totals of a real table, so that
 * guessing those gets no more than half of it right.
 */
const ROUND: readonly Wanted[] = [
  { shape: 'pinfu', won: 'self-draw', total: exactly(20) },
  { shape: 'pinfu', won: 'ron', total: exactly(30) },
  { shape: 'seven-pairs', total: exactly(25) },
  { shape: 'melds', won: 'self-draw', total: exactly(30) },
  // One Kan of 2 to 8 still fits in it, so that a Kan does not always mean 50 or more.
  { shape: 'melds', won: 'self-draw', total: exactly(40), kans: 0.4 },
  { shape: 'melds', won: 'ron', total: exactly(40) },
  { shape: 'melds', won: 'ron', total: exactly(40) },
  { shape: 'melds', total: exactly(50) },
  { shape: 'melds', total: exactly(60) },
  { shape: 'melds', total: (total) => total >= 70 },
];

/** A hand put together at random. It may break any rule but its shape. */
function proposeHand({ shape, won, kans: kanShare = 0.15 }: Wanted, random: Random): FuHand | null {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const seat = pick(SEATS);
  const kans: TileKind[] = [];
  let concealed: TileKind[] = [];
  if (shape === 'seven-pairs') {
    concealed = shuffle(ALL_KINDS, random).slice(0, 7).flatMap((kind) => [kind, kind]);
  } else {
    for (let meld = 0; meld < 4; meld++) {
      const roll = shape === 'pinfu' ? 0 : random();
      if (roll < 0.5) {
        const low = pick(SUITED_KINDS.filter((kind) => rankOf(kind) <= 7));
        const at = ALL_KINDS.indexOf(low);
        concealed.push(...ALL_KINDS.slice(at, at + 3));
      } else {
        const kind = pick(ALL_KINDS);
        if (roll < 1 - kanShare) concealed.push(kind, kind, kind);
        else kans.push(kind);
      }
    }
    // Pairs that add fu are rarer among all kinds than they are worth practising.
    const valued = [...DRAGON_KINDS, WIND_TILES[seat], WIND_TILES[ROUND_WIND]];
    const pair = pick(shape === 'melds' && random() < 0.3 ? valued : ALL_KINDS);
    concealed.push(pair, pair);
  }
  const all = [...concealed, ...kans.flatMap((kind) => [kind, kind, kind, kind])];
  if (all.some((kind) => all.filter((other) => other === kind).length > COPIES_PER_KIND)) return null;
  const [winning, ...rest] = shuffle(concealed, random);
  return layFuHand(rest, winning!, kans, won ?? pick(['self-draw', 'ron']), seat);
}

/** The hands of a round, in random order. */
export function dealFuHands(random: Random): FuHand[] {
  const deal = (wanted: Wanted): FuHand => {
    for (;;) {
      const hand = proposeHand(wanted, random);
      const counted = hand && countFuHand(hand);
      if (counted && wanted.total(counted.total)) return hand;
    }
  };
  return shuffle(ROUND.map(deal), random);
}
