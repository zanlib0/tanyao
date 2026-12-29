/** The four levels, as data. Rules read these fields; they never test a level's id. */
import { DRAGON_KINDS, SUITED_KINDS, WIND_KINDS, type TileKind, type Wind } from './tiles';
import type { YakuId } from './yaku';

export type LevelId = 'baby' | 'junior' | 'family' | 'riichi';

export interface LevelConfig {
  readonly id: LevelId;
  /** 1-4, the order on the road. */
  readonly number: number;
  readonly name: string;
  /** What the level is, or adds to the one before, on the road. */
  readonly summary: string;
  /** Kinds in play, four of each. */
  readonly kinds: readonly TileKind[];
  /** Tiles held before drawing. */
  readonly handSize: number;
  /** A standard win is this many melds and a pair. */
  readonly melds: number;
  readonly sevenPairs: boolean;
  readonly thirteenOrphans: boolean;
  /** Seats the player can be given; more than one means a random seat each hand. */
  readonly seats: readonly Wind[];
  /** Draws in a hand by seat, counting the first. */
  readonly draws: Readonly<Record<Wind, number>>;
  readonly riichi: boolean;
  /** Dora and uradora. */
  readonly dora: boolean;
  readonly closedKan: boolean;
  /** Each Kan reveals another dora indicator (with its uradora). */
  readonly kanDora: boolean;
  /** How many opponents discard after each of the player's discards. They do nothing else. */
  readonly opponents: 0 | 3;
  readonly scoring: 'han' | 'fu';
  /** The only yaku this level scores. */
  readonly yaku: readonly YakuId[];
}

export const ROUND_WIND: Wind = 'east';

const EVERY_SEAT: readonly Wind[] = ['east', 'south', 'west', 'north'];
// Alone, a hand can only be won by self-draw, so it has more draws than at a table.
const SOLO_DRAWS = { east: 30, south: 30, west: 30, north: 30 };
// As at a four-player table. Where the player always goes first, that is 17: 120 tiles,
// less four hands of 13 and two dora tiles, leaves 66.
const FIRST_SEAT_DRAWS = { east: 17, south: 17, west: 17, north: 17 };
const TABLE_DRAWS = { east: 18, south: 18, west: 17, north: 17 };

const BABY_YAKU: readonly YakuId[] = ['menzen-tsumo', 'riichi', 'tanyao'];

const JUNIOR_YAKU: readonly YakuId[] = [
  ...BABY_YAKU,
  'yakuhai-dragon',
  'chanta',
  'sanshoku-doujun',
  'ittsu',
  'toitoi',
  'chiitoitsu',
  'honitsu',
  'chinitsu',
];

const FAMILY_YAKU: readonly YakuId[] = [
  ...JUNIOR_YAKU,
  'ippatsu',
  'haitei',
  'rinshan',
  'iipeiko',
  'double-riichi',
  'honroutou',
  'sanshoku-doukou',
  'san-ankou',
  'shousangen',
  'junchan',
  'ryanpeiko',
  'tenhou',
  'chiihou',
  'suuankou',
  'daisangen',
  'chinroutou',
  'ryuuiisou',
  'chuuren-poutou',
];

const RIICHI_YAKU: readonly YakuId[] = [
  ...FAMILY_YAKU,
  'pinfu',
  'yakuhai-seat-wind',
  'yakuhai-round-wind',
  'sankantsu',
  'kokushi-musou',
  'shousuushii',
  'daisuushii',
  'tsuuiisou',
  'suukantsu',
];

const baby: LevelConfig = {
  id: 'baby',
  number: 1,
  name: 'Baby',
  summary: 'Shorter hands, only number tiles.',
  kinds: SUITED_KINDS,
  handSize: 10,
  melds: 3,
  sevenPairs: false,
  thirteenOrphans: false,
  seats: ['east'],
  draws: SOLO_DRAWS,
  riichi: true,
  dora: false,
  closedKan: false,
  kanDora: false,
  opponents: 0,
  scoring: 'han',
  yaku: BABY_YAKU,
};

const junior: LevelConfig = {
  ...baby,
  id: 'junior',
  number: 2,
  name: 'Junior',
  summary: 'Dragons, longer hands, Seven Pairs and dora.',
  kinds: [...SUITED_KINDS, ...DRAGON_KINDS],
  handSize: 13,
  melds: 4,
  sevenPairs: true,
  dora: true,
  yaku: JUNIOR_YAKU,
};

const family: LevelConfig = {
  ...junior,
  id: 'family',
  number: 3,
  name: 'Family',
  summary: 'Opponents, Ron, furiten, closed Kan and more yaku.',
  draws: FIRST_SEAT_DRAWS,
  closedKan: true,
  opponents: 3,
  yaku: FAMILY_YAKU,
};

const riichi: LevelConfig = {
  ...family,
  id: 'riichi',
  number: 4,
  name: 'Riichi',
  summary: 'Winds, fu, Thirteen Orphans and Kan dora.',
  kinds: [...SUITED_KINDS, ...WIND_KINDS, ...DRAGON_KINDS],
  thirteenOrphans: true,
  seats: EVERY_SEAT,
  draws: TABLE_DRAWS,
  kanDora: true,
  scoring: 'fu',
  yaku: RIICHI_YAKU,
};

/** In the order of the road. */
export const LEVELS: readonly LevelConfig[] = [baby, junior, family, riichi];

export function isLevelId(value: string): value is LevelId {
  return LEVELS.some((level) => level.id === value);
}

export function getLevel(id: LevelId): LevelConfig {
  return LEVELS.find((level) => level.id === id)!;
}

/** The yaku a level has that the one before it does not. */
export function addedYaku(level: LevelConfig): readonly YakuId[] {
  const before = LEVELS[LEVELS.indexOf(level) - 1]?.yaku ?? [];
  return level.yaku.filter((id) => !before.includes(id));
}
