/** Scoring a winning hand: which yaku it has, and what they pay. */
import { calledTiles, waitOf, winReadings, type HandKinds, type WinReading } from './analysis';
import { basePoints, countFu, pairValues, paymentFor, ronPaymentFor, worthOf, type Fu, type Limit, type Payment } from './fu';
import { ROUND_WIND, type LevelConfig } from './levels';
import {
  doraFromIndicator,
  isDragon,
  isHonour,
  isTerminal,
  isTerminalOrHonour,
  isWind,
  rankOf,
  suitOf,
  WIND_KINDS,
  WIND_TILES,
  type TileKind,
  type Wind,
} from './tiles';
import type { YakuId } from './yaku';

/** How the hand was won. */
export interface WinContext {
  readonly selfDrawn: boolean;
  readonly riichi: boolean;
  /** Riichi on the first turn, with no Kan before it. */
  readonly doubleRiichi?: boolean;
  /** The first draw after Riichi, with no Kan since. */
  readonly ippatsu?: boolean;
  /** The last draw of the hand. */
  readonly haitei?: boolean;
  /** A Kan replacement tile. */
  readonly rinshan?: boolean;
  /** The first draw of the hand, with no Kan. */
  readonly firstDraw?: boolean;
  readonly seat?: Wind;
  /** The dora indicators turned face up. */
  readonly doraIndicators?: readonly TileKind[];
  /** Counted only after Riichi. */
  readonly uraIndicators?: readonly TileKind[];
}

/** What a yaku's check is given: one reading of the winning hand. */
export interface YakuInput {
  readonly win: WinReading;
  /** Every tile of the hand, kans included. */
  readonly tiles: readonly TileKind[];
  readonly winningTile: TileKind;
  readonly context: WinContext;
}

export interface YakuRule {
  readonly name: string;
  readonly han: number;
  /** Whether the reading has it, or how many times it does. */
  readonly check: (input: YakuInput) => boolean | number;
  /** Yaku that are not also scored when this one is. */
  readonly replaces?: readonly YakuId[];
  /** Stands alone: ordinary yaku and dora are not counted beside it. */
  readonly yakuman?: boolean;
  /** In an open hand: one han less, or not at all. Left out, it is worth the same. */
  readonly open?: 'less' | 'closed';
}

/** What a yaku is worth in an open hand, or null if it needs a closed one. */
export function openHan({ han, open }: YakuRule): number | null {
  if (open === 'closed') return null;
  return open === 'less' ? han - 1 : han;
}

/** What a yakuman counts as, on the han table. */
export const YAKUMAN_HAN = 14;

export type YakuTable = Readonly<Partial<Record<YakuId, YakuRule>>>;

/** The groups of a reading, the pair last. Thirteen Orphans has none. */
function groupsOf(win: WinReading): readonly (readonly TileKind[])[] {
  if (win.shape === 'standard') return [...win.melds.map((meld) => meld.tiles), [win.pair, win.pair]];
  return win.shape === 'seven-pairs' ? win.pairs.map((kind) => [kind, kind]) : [];
}

const meldsOf = (win: WinReading) => (win.shape === 'standard' ? win.melds : []);

/** The first tile of each sequence, e.g. `4p` for 456 dots. */
const sequenceStarts = (win: WinReading): TileKind[] =>
  meldsOf(win).flatMap((meld) => (meld.type === 'sequence' ? [meld.tiles[0]!] : []));

/** Triplets and kans, by their tile. */
const tripletKinds = (win: WinReading): TileKind[] =>
  meldsOf(win).flatMap((meld) => (meld.type === 'sequence' ? [] : [meld.tiles[0]!]));

const suitsIn = (tiles: readonly TileKind[]) =>
  new Set(tiles.filter((kind) => !isHonour(kind)).map(suitOf));

/** A terminal or honour in every group and the pair, and at least one sequence. */
const outsideHand = (win: WinReading, has: (kind: TileKind) => boolean) =>
  win.shape === 'standard' &&
  sequenceStarts(win).length > 0 &&
  groupsOf(win).every((group) => group.some(has));

const isOpen = (win: WinReading) => meldsOf(win).some((meld) => meld.open);

/** Triplets and kans that no discard made or completed: the winning tile's own only if self-drawn. */
const concealedTriplets = (win: WinReading, context: WinContext): number =>
  meldsOf(win).filter(
    (meld, index) =>
      !meld.open &&
      (meld.type === 'kan' ||
        (meld.type === 'triplet' &&
          (context.selfDrawn || (win.shape === 'standard' && win.completes !== index)))),
  ).length;

/** How many pairs of identical sequences there are. */
function twinSequences(win: WinReading): number {
  const starts = sequenceStarts(win);
  return [...new Set(starts)].reduce(
    (pairs, start) => pairs + Math.floor(starts.filter((other) => other === start).length / 2),
    0,
  );
}

const dragonPair = (win: WinReading) => win.shape === 'standard' && isDragon(win.pair);
const dragonTriplets = (win: WinReading) => tripletKinds(win).filter(isDragon).length;

const windTriplets = (win: WinReading) => tripletKinds(win).filter(isWind).length;
const kanCount = (win: WinReading) => meldsOf(win).filter((meld) => meld.type === 'kan').length;

function pinfu({ win, winningTile, context }: YakuInput): boolean {
  return (
    win.shape === 'standard' &&
    !isOpen(win) &&
    sequenceStarts(win).length === win.melds.length &&
    pairValues(win.pair, context.seat).length === 0 &&
    waitOf(win, winningTile) === 'open'
  );
}

const windYakuhai = (win: WinReading, wind: Wind | undefined) =>
  wind !== undefined && tripletKinds(win).includes(WIND_TILES[wind]);

const GREEN_KINDS: readonly TileKind[] = ['2s', '3s', '4s', '6s', '8s', '6z'];

/** 1112345678999 of one suit, and any tile of that suit, all in hand. */
function nineGates({ win, tiles }: YakuInput): boolean {
  if (win.shape !== 'standard' || win.melds.some((meld) => meld.type === 'kan')) return false;
  if (tiles.some(isHonour) || suitsIn(tiles).size !== 1) return false;
  return ([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).every(
    (rank) =>
      tiles.filter((kind) => rankOf(kind) === rank).length >= (rank === 1 || rank === 9 ? 3 : 1),
  );
}

function yakuman(name: string, check: YakuRule['check'], open?: 'closed'): YakuRule {
  return { name, han: YAKUMAN_HAN, yakuman: true, check, open };
}

/** A level scores the entries named in its `yaku` list. */
export const YAKU_RULES: YakuTable = {
  'menzen-tsumo': { name: 'Fully Concealed Hand', han: 1, check: ({ context }) => context.selfDrawn, open: 'closed' },
  riichi: { name: 'Riichi', han: 1, check: ({ context }) => context.riichi, open: 'closed' },
  tanyao: {
    name: 'All Simples',
    han: 1,
    check: ({ tiles }) => tiles.every((kind) => !isTerminalOrHonour(kind)),
  },
  'yakuhai-dragon': {
    name: 'Dragon Triplet',
    han: 1,
    check: ({ win }) => dragonTriplets(win),
  },
  chanta: { name: 'Half Outside Hand', han: 2, check: ({ win }) => outsideHand(win, isTerminalOrHonour), open: 'less' },
  'sanshoku-doujun': {
    name: 'Mixed Triple Sequence',
    han: 2,
    open: 'less',
    check: ({ win }) => {
      const starts = sequenceStarts(win);
      return starts.some((start) =>
        (['m', 'p', 's'] as const).every((suit) => starts.includes(`${start[0]}${suit}` as TileKind)),
      );
    },
  },
  ittsu: {
    name: 'Pure Straight',
    han: 2,
    open: 'less',
    check: ({ win }) => {
      const starts = sequenceStarts(win);
      return (['m', 'p', 's'] as const).some((suit) =>
        ([1, 4, 7] as const).every((rank) => starts.includes(`${rank}${suit}`)),
      );
    },
  },
  toitoi: {
    name: 'All Triplets',
    han: 2,
    check: ({ win }) => win.shape === 'standard' && sequenceStarts(win).length === 0,
  },
  chiitoitsu: { name: 'Seven Pairs', han: 2, check: ({ win }) => win.shape === 'seven-pairs', open: 'closed' },
  honitsu: {
    name: 'Half Flush',
    han: 3,
    open: 'less',
    check: ({ tiles }) => suitsIn(tiles).size === 1 && tiles.some(isHonour),
  },
  chinitsu: {
    name: 'Full Flush',
    han: 6,
    open: 'less',
    replaces: ['honitsu'],
    check: ({ tiles }) => suitsIn(tiles).size === 1 && !tiles.some(isHonour),
  },
  ippatsu: {
    name: 'Ippatsu',
    han: 1,
    open: 'closed',
    check: ({ context }) => context.riichi && context.ippatsu === true,
  },
  haitei: {
    name: 'Under the Sea',
    han: 1,
    check: ({ context }) => context.selfDrawn && context.haitei === true,
  },
  rinshan: {
    name: 'After a Kan',
    han: 1,
    check: ({ context }) => context.selfDrawn && context.rinshan === true,
  },
  iipeiko: { name: 'Pure Double Sequence', han: 1, check: ({ win }) => twinSequences(win) >= 1, open: 'closed' },
  'double-riichi': {
    name: 'Double Riichi',
    han: 2,
    open: 'closed',
    replaces: ['riichi'],
    check: ({ context }) => context.riichi && context.doubleRiichi === true,
  },
  honroutou: {
    name: 'All Terminals and Honours',
    han: 2,
    replaces: ['chanta'],
    check: ({ tiles }) => tiles.every(isTerminalOrHonour),
  },
  'sanshoku-doukou': {
    name: 'Triple Triplets',
    han: 2,
    check: ({ win }) => {
      const triplets = tripletKinds(win).filter((kind) => !isHonour(kind));
      return triplets.some((triplet) =>
        (['m', 'p', 's'] as const).every((suit) =>
          triplets.includes(`${triplet[0]}${suit}` as TileKind),
        ),
      );
    },
  },
  'san-ankou': {
    name: 'Three Concealed Triplets',
    han: 2,
    check: ({ win, context }) => concealedTriplets(win, context) >= 3,
  },
  shousangen: {
    name: 'Little Three Dragons',
    han: 2,
    check: ({ win }) => dragonPair(win) && dragonTriplets(win) === 2,
  },
  junchan: {
    name: 'Fully Outside Hand',
    han: 3,
    open: 'less',
    replaces: ['chanta'],
    check: ({ win }) => outsideHand(win, isTerminal),
  },
  ryanpeiko: {
    name: 'Twice Pure Double Sequence',
    han: 3,
    open: 'closed',
    replaces: ['iipeiko', 'chiitoitsu'],
    check: ({ win }) => twinSequences(win) >= 2,
  },
  pinfu: { name: 'Pinfu', han: 1, check: pinfu, open: 'closed' },
  'yakuhai-seat-wind': {
    name: 'Seat Wind',
    han: 1,
    check: ({ win, context }) => windYakuhai(win, context.seat),
  },
  'yakuhai-round-wind': {
    name: 'Round Wind',
    han: 1,
    check: ({ win }) => windYakuhai(win, ROUND_WIND),
  },
  sankantsu: { name: 'Three Kans', han: 2, check: ({ win }) => kanCount(win) >= 3 },
  tenhou: yakuman(
    'Blessing of Heaven',
    ({ context }) => context.selfDrawn && context.firstDraw === true && context.seat === 'east',
    'closed',
  ),
  suuankou: yakuman('Four Concealed Triplets', ({ win, context }) => concealedTriplets(win, context) === 4, 'closed'),
  daisangen: yakuman('Big Three Dragons', ({ win }) => dragonTriplets(win) === 3),
  chinroutou: yakuman('All Terminals', ({ tiles }) => tiles.every(isTerminal)),
  ryuuiisou: yakuman('All Green', ({ tiles }) => tiles.every((kind) => GREEN_KINDS.includes(kind))),
  'chuuren-poutou': yakuman('Nine Gates', nineGates, 'closed'),
  chiihou: yakuman(
    'Blessing of Earth',
    ({ context }) =>
      context.selfDrawn &&
      context.firstDraw === true &&
      context.seat !== undefined &&
      context.seat !== 'east',
    'closed',
  ),
  'kokushi-musou': yakuman('Thirteen Orphans', ({ win }) => win.shape === 'thirteen-orphans', 'closed'),
  shousuushii: yakuman(
    'Four Little Winds',
    ({ win }) => win.shape === 'standard' && WIND_KINDS.includes(win.pair) && windTriplets(win) === 3,
  ),
  daisuushii: {
    ...yakuman('Four Big Winds', ({ win }) => windTriplets(win) === 4),
    replaces: ['shousuushii'],
  },
  tsuuiisou: yakuman('All Honours', ({ tiles }) => tiles.every(isHonour)),
  suukantsu: yakuman('Four Kans', ({ win }) => kanCount(win) === 4),
};

export interface ScoredYaku {
  readonly id: YakuId;
  readonly name: string;
  readonly han: number;
  /** How many times the hand has it: three dragon triplets are Yakuhai three times. */
  readonly times: number;
  readonly yakuman: boolean;
}

export interface Score {
  /** The highest-scoring reading. */
  readonly reading: WinReading;
  /**
   * In the order of the level's list. Empty for a Ron, or an open hand's
   * self-draw, without a yaku, which is not a win: dora, han and payment are
   * then 0, and there are no fu.
   */
  readonly yaku: readonly ScoredYaku[];
  /** Han from dora and from uradora. They are not yaku. */
  readonly dora: number;
  readonly uradora: number;
  /** How many yakuman; `yaku` then holds only those, and there is no dora. */
  readonly yakuman: number;
  /**
   * Yaku, dora and uradora together. For a yakuman, `YAKUMAN_HAN` on the han
   * table, however many; with fu it is 0, as han then play no part.
   */
  readonly han: number;
  /** Counted only where the level scores with fu, and never for a yakuman or without a win. */
  readonly fu?: Fu;
  /** On the han table: one share, which the payments are multiples of. */
  readonly share?: number;
  /** With fu: the base points, and the limit that set them, if one did. */
  readonly base?: number;
  readonly limit?: Limit | null;
  /** What the hand takes by Ron. With fu, a self-draw can collect slightly more. */
  readonly worth: number;
  readonly payment: Payment;
  /** Whether the hand would still have a yaku if won from another player's discard. */
  readonly yakuWithoutSelfDraw: boolean;
}

/** Lowest han for each size of share on the han table, highest first. */
export const HAN_TABLE: readonly (readonly [han: number, share: number])[] = [
  [YAKUMAN_HAN, 8000],
  [11, 6000],
  [8, 4000],
  [6, 3000],
  [4, 2000],
  [3, 1000],
  [2, 500],
  [1, 300],
];

/** How many shares of the han table a discarder pays: their own and the other two. */
export const HAN_RON_SHARES = 3;

/** One share on the han table. */
export function shareForHan(han: number): number {
  return HAN_TABLE.find(([min]) => han >= min)?.[1] ?? 0;
}

/** Who pays: by self-draw each of the other three pays one share, by Ron the discarder pays all three. */
export function hanPayment(han: number, selfDrawn: boolean): Payment {
  const share = shareForHan(han);
  const total = HAN_RON_SHARES * share;
  return selfDrawn ? { each: share, total } : { each: 0, fromDiscarder: total, total };
}

function yakuOf(input: YakuInput, level: LevelConfig, rules: YakuTable): ScoredYaku[] {
  const found = level.yaku.flatMap((id) => {
    const rule = rules[id];
    if (!rule) return [];
    const worth = isOpen(input.win) ? openHan(rule) : rule.han;
    const times = Number(rule.check(input));
    if (worth === null || times <= 0) return [];
    return [{ id, name: rule.name, han: worth * times, times, yakuman: rule.yakuman === true }];
  });
  const replaced = new Set(found.flatMap(({ id }) => rules[id]!.replaces ?? []));
  const counted = found.filter(({ id }) => !replaced.has(id));
  const yakumanOnly = counted.filter((yaku) => yaku.yakuman);
  return yakumanOnly.length > 0 ? yakumanOnly : counted;
}

const countYakuman = (yaku: readonly ScoredYaku[]) => yaku.filter((found) => found.yakuman).length;

const countDora = (tiles: readonly TileKind[], indicators: readonly TileKind[] = []) =>
  indicators.reduce((sum, indicator) => {
    const dora = doraFromIndicator(indicator);
    return sum + tiles.filter((kind) => kind === dora).length;
  }, 0);

type ReadingScore = Omit<Score, 'yakuWithoutSelfDraw'>;

/** What one reading of the hand is worth. */
function scoreReading(input: YakuInput, level: LevelConfig, rules: YakuTable): ReadingScore {
  const { win, tiles, winningTile, context } = input;
  const yaku = yakuOf(input, level, rules);
  const yakuman = countYakuman(yaku);
  // A closed self-draw has Fully Concealed Hand; an open one can have no yaku.
  const worthless = yaku.length === 0 && (!context.selfDrawn || isOpen(win));
  const counted = level.dora && yakuman === 0 && !worthless;
  const dora = counted ? countDora(tiles, context.doraIndicators) : 0;
  // An open hand cannot have declared Riichi.
  const uradora = counted && context.riichi && !isOpen(win) ? countDora(tiles, context.uraIndicators) : 0;
  const han = yaku.reduce((sum, found) => sum + found.han, 0) + dora + uradora;
  const scored = { reading: win, yaku, dora, uradora, yakuman };

  if (level.scoring === 'han') {
    // Several yakuman still count as one on the han table.
    const tableHan = yakuman > 0 ? YAKUMAN_HAN : han;
    const payment = hanPayment(tableHan, context.selfDrawn);
    return { ...scored, han: tableHan, share: shareForHan(tableHan), worth: payment.total, payment };
  }

  const fu =
    yakuman > 0 || worthless
      ? undefined
      : countFu(win, winningTile, context, yaku.some((found) => found.id === 'pinfu'));
  const { points, limit } = basePoints(fu?.total ?? 0, han, yakuman);
  const pay = context.selfDrawn ? paymentFor : ronPaymentFor;
  const seat = context.seat ?? 'east';
  return {
    ...scored,
    han: yakuman > 0 ? 0 : han,
    ...(fu && { fu }),
    base: points,
    limit,
    worth: worthOf(points, seat),
    payment: pay(points, seat),
  };
}

/** Most points first; then a yakuman over a counted hand, then han, then fu. */
export const compareScores = (a: ReadingScore, b: ReadingScore) =>
  a.payment.total - b.payment.total ||
  a.yakuman - b.yakuman ||
  a.han - b.han ||
  (a.fu?.total ?? 0) - (b.fu?.total ?? 0);

/**
 * Scores a complete hand, whose concealed tiles include the winning tile, a
 * discard taken by Ron too. Returns null if the hand is not complete.
 */
export function scoreHand(
  hand: HandKinds,
  winningTile: TileKind,
  context: WinContext,
  level: LevelConfig,
  rules: YakuTable = YAKU_RULES,
): Score | null {
  const wins = winReadings(hand, winningTile, level);
  const tiles = [
    ...hand.concealed,
    ...calledTiles(hand.calls),
    ...(hand.kans ?? []).flatMap((k) => [k, k, k, k]),
  ];

  // On a tie the first reading stands.
  let best: ReadingScore | null = null;
  for (const win of wins) {
    const score = scoreReading({ win, tiles, winningTile, context }, level, rules);
    if (!best || compareScores(score, best) > 0) best = score;
  }
  if (!best) return null;

  const fromDiscard = { ...context, selfDrawn: false };
  return {
    ...best,
    yakuWithoutSelfDraw: wins.some(
      (win) => yakuOf({ win, tiles, winningTile, context: fromDiscard }, level, rules).length > 0,
    ),
  };
}
