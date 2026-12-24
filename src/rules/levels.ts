/** The five levels, as data. Rules read these fields; they never test a level's id. */
import { DRAGON_KINDS, SUITED_KINDS, WIND_KINDS, type TileKind, type Wind } from './tiles';
import type { YakuId } from './yaku';

export type LevelId = 'baby' | 'junior' | 'family' | 'riichi' | 'riichi-fu';

export interface LevelConfig {
  readonly id: LevelId;
  /** 1-5, the order in the picker. */
  readonly number: number;
  readonly name: string;
  /** What the level is, or adds to the one before, in the picker. */
  readonly summary: string;
  /** Whether the level is finished and can be chosen. */
  readonly available: boolean;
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
  readonly scoring: 'han' | 'fu';
  /** The only yaku this level scores. */
  readonly yaku: readonly YakuId[];
}

export const ROUND_WIND: Wind = 'east';

const EVERY_SEAT: readonly Wind[] = ['east', 'south', 'west', 'north'];
// The draw limit stands in for a four-player table.
const EAST_ONLY_DRAWS = { east: 17, south: 17, west: 17, north: 17 };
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
  'chiihou',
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
  summary: 'Three suits. Make three melds and a pair.',
  available: true,
  kinds: SUITED_KINDS,
  handSize: 10,
  melds: 3,
  sevenPairs: false,
  thirteenOrphans: false,
  seats: ['east'],
  draws: EAST_ONLY_DRAWS,
  riichi: true,
  dora: false,
  closedKan: false,
  kanDora: false,
  scoring: 'han',
  yaku: BABY_YAKU,
};

const junior: LevelConfig = {
  ...baby,
  id: 'junior',
  number: 2,
  name: 'Junior',
  summary: 'Adds dragons, longer hands, Seven Pairs and dora.',
  available: true,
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
  summary: 'Adds the closed Kan and many more yaku.',
  available: true,
  closedKan: true,
  yaku: FAMILY_YAKU,
};

const riichi: LevelConfig = {
  ...family,
  id: 'riichi',
  number: 4,
  name: 'Riichi',
  summary: 'Adds winds, a seat wind and Thirteen Orphans.',
  available: true,
  kinds: [...SUITED_KINDS, ...WIND_KINDS, ...DRAGON_KINDS],
  thirteenOrphans: true,
  seats: EVERY_SEAT,
  draws: TABLE_DRAWS,
  kanDora: true,
  yaku: RIICHI_YAKU,
};

const riichiFu: LevelConfig = {
  ...riichi,
  id: 'riichi-fu',
  number: 5,
  name: 'Riichi with fu',
  summary: 'The same game, scored with fu.',
  available: false,
  scoring: 'fu',
};

/** In picker order. */
export const LEVELS: readonly LevelConfig[] = [baby, junior, family, riichi, riichiFu];

export function isLevelId(value: string): value is LevelId {
  return LEVELS.some((level) => level.id === value);
}

export function getLevel(id: LevelId): LevelConfig {
  return LEVELS.find((level) => level.id === id)!;
}
