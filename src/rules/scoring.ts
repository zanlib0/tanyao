/** Scoring a winning hand: which yaku it has, and what they pay. */
import { winReadings, type HandKinds, type WinReading } from './analysis';
import type { LevelConfig } from './levels';
import { isHonour, isTerminal, type TileKind } from './tiles';
import type { YakuId } from './yaku';

/** How the hand was won. */
export interface WinContext {
  readonly selfDrawn: boolean;
  readonly riichi: boolean;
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

/** A level scores the entries named in its `yaku` list. */
export const YAKU_RULES: YakuTable = {
  'menzen-tsumo': { name: 'Menzen Tsumo', han: 1, check: ({ context }) => context.selfDrawn },
  riichi: { name: 'Riichi', han: 1, check: ({ context }) => context.riichi },
  tanyao: {
    name: 'Tanyao',
    han: 1,
    check: ({ tiles }) => tiles.every((kind) => !isHonour(kind) && !isTerminal(kind)),
  },
};

export interface ScoredYaku {
  readonly id: YakuId;
  readonly name: string;
  readonly han: number;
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
    return times > 0 ? [{ id, name: rule.name, han: rule.han * times }] : [];
  });
  const replaced = new Set(found.flatMap(({ id }) => rules[id]!.replaces ?? []));
  return found.filter(({ id }) => !replaced.has(id));
}

const totalHan = (yaku: readonly ScoredYaku[]) => yaku.reduce((sum, { han }) => sum + han, 0);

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

  const fromDiscard = { ...context, selfDrawn: false };
  const each = pointsForHan(best.han);
  return {
    ...best,
    payment: { each, total: each * 3 },
    yakuWithoutSelfDraw: wins.some(
      (win) => yakuOf({ win, tiles, winningTile, context: fromDiscard }, level, rules).length > 0,
    ),
  };
}
