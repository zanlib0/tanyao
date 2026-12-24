/** Scoring a winning hand: which yaku it has, and what they pay. */
import { winReadings, type HandKinds, type WinReading } from './analysis';
import type { LevelConfig } from './levels';
import {
  doraFromIndicator,
  isDragon,
  isHonour,
  isTerminalOrHonour,
  suitOf,
  type TileKind,
} from './tiles';
import type { YakuId } from './yaku';

/** How the hand was won. */
export interface WinContext {
  readonly selfDrawn: boolean;
  readonly riichi: boolean;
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
}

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

/** A level scores the entries named in its `yaku` list. */
export const YAKU_RULES: YakuTable = {
  'menzen-tsumo': { name: 'Menzen Tsumo', han: 1, check: ({ context }) => context.selfDrawn },
  riichi: { name: 'Riichi', han: 1, check: ({ context }) => context.riichi },
  tanyao: {
    name: 'Tanyao',
    han: 1,
    check: ({ tiles }) => tiles.every((kind) => !isTerminalOrHonour(kind)),
  },
  'yakuhai-dragon': {
    name: 'Yakuhai',
    han: 1,
    check: ({ win }) => tripletKinds(win).filter(isDragon).length,
  },
  chanta: { name: 'Chanta', han: 2, check: ({ win }) => outsideHand(win, isTerminalOrHonour) },
  'sanshoku-doujun': {
    name: 'Sanshoku Doujun',
    han: 2,
    check: ({ win }) => {
      const starts = sequenceStarts(win);
      return starts.some((start) =>
        (['m', 'p', 's'] as const).every((suit) => starts.includes(`${start[0]}${suit}` as TileKind)),
      );
    },
  },
  ittsu: {
    name: 'Ittsu',
    han: 2,
    check: ({ win }) => {
      const starts = sequenceStarts(win);
      return (['m', 'p', 's'] as const).some((suit) =>
        ([1, 4, 7] as const).every((rank) => starts.includes(`${rank}${suit}`)),
      );
    },
  },
  toitoi: {
    name: 'Toitoi',
    han: 2,
    check: ({ win }) => win.shape === 'standard' && sequenceStarts(win).length === 0,
  },
  chiitoitsu: { name: 'Chiitoitsu', han: 2, check: ({ win }) => win.shape === 'seven-pairs' },
  honitsu: {
    name: 'Honitsu',
    han: 3,
    check: ({ tiles }) => suitsIn(tiles).size === 1 && tiles.some(isHonour),
  },
  chinitsu: {
    name: 'Chinitsu',
    han: 6,
    replaces: ['honitsu'],
    check: ({ tiles }) => suitsIn(tiles).size === 1 && !tiles.some(isHonour),
  },
};

export interface ScoredYaku {
  readonly id: YakuId;
  readonly name: string;
  readonly han: number;
  /** How many times the hand has it: three dragon triplets are Yakuhai three times. */
  readonly times: number;
}

/** Paid by three imaginary opponents. */
export interface Payment {
  readonly each: number;
  readonly total: number;
}

export interface Score {
  /** The highest-scoring reading. */
  readonly reading: WinReading;
  /** In the order of the level's list. */
  readonly yaku: readonly ScoredYaku[];
  /** Han from dora and from uradora. They are not yaku. */
  readonly dora: number;
  readonly uradora: number;
  /** Yaku, dora and uradora together. */
  readonly han: number;
  readonly payment: Payment;
  /** Whether the hand would still have a yaku if won from another player's discard. */
  readonly yakuWithoutSelfDraw: boolean;
}

/** Lowest han that earns each number of points, highest first. */
export const HAN_TABLE: readonly (readonly [han: number, points: number])[] = [
  [14, 8000],
  [11, 6000],
  [8, 4000],
  [6, 3000],
  [4, 2000],
  [3, 1000],
  [2, 500],
  [1, 300],
];

/** What each opponent pays. */
export function pointsForHan(han: number): number {
  return HAN_TABLE.find(([min]) => han >= min)?.[1] ?? 0;
}

function yakuOf(input: YakuInput, level: LevelConfig, rules: YakuTable): ScoredYaku[] {
  const found = level.yaku.flatMap((id) => {
    const rule = rules[id];
    if (!rule) return [];
    const times = Number(rule.check(input));
    return times > 0 ? [{ id, name: rule.name, han: rule.han * times, times }] : [];
  });
  const replaced = new Set(found.flatMap(({ id }) => rules[id]!.replaces ?? []));
  return found.filter(({ id }) => !replaced.has(id));
}

const totalHan = (yaku: readonly ScoredYaku[]) => yaku.reduce((sum, { han }) => sum + han, 0);

const countDora = (tiles: readonly TileKind[], indicators: readonly TileKind[] = []) =>
  indicators.reduce((sum, indicator) => {
    const dora = doraFromIndicator(indicator);
    return sum + tiles.filter((kind) => kind === dora).length;
  }, 0);

/**
 * Scores a complete hand, whose concealed tiles include the winning tile.
 * Returns null if the hand is not complete.
 */
export function scoreHand(
  hand: HandKinds,
  winningTile: TileKind,
  context: WinContext,
  level: LevelConfig,
  rules: YakuTable = YAKU_RULES,
): Score | null {
  const wins = winReadings(hand, winningTile, level);
  const tiles = [...hand.concealed, ...(hand.kans ?? []).flatMap((k) => [k, k, k, k])];

  let best: { reading: WinReading; yaku: ScoredYaku[]; han: number } | null = null;
  for (const win of wins) {
    const yaku = yakuOf({ win, tiles, winningTile, context }, level, rules);
    const han = totalHan(yaku);
    if (!best || han > best.han) best = { reading: win, yaku, han };
  }
  if (!best) return null;

  // The same for every reading, so they never change which one is best.
  const dora = level.dora ? countDora(tiles, context.doraIndicators) : 0;
  const uradora = level.dora && context.riichi ? countDora(tiles, context.uraIndicators) : 0;
  const han = best.han + dora + uradora;

  const fromDiscard = { ...context, selfDrawn: false };
  const each = pointsForHan(han);
  return {
    ...best,
    dora,
    uradora,
    han,
    payment: { each, total: each * 3 },
    yakuWithoutSelfDraw: wins.some(
      (win) => yakuOf({ win, tiles, winningTile, context: fromDiscard }, level, rules).length > 0,
    ),
  };
}
