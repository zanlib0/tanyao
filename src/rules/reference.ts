/** What the reference panel says about each yaku. A level shows the ones on its list. */
import type { LevelConfig } from './levels';
import { parseTiles } from './notation';
import type { TileKind } from './tiles';
import type { YakuId } from './yaku';

export interface YakuReference {
  readonly explanation: string;
  /** A winning hand that has the yaku, in tile notation, split into its groups. */
  readonly example: string;
  /** The same for a level of three melds, where the yaku is on such a level. */
  readonly short?: string;
  /** Said as well in a level that also scores this other yaku. */
  readonly beside?: { readonly yaku: YakuId; readonly note: string };
}

export const YAKU_REFERENCE: Readonly<Partial<Record<YakuId, YakuReference>>> = {
  'menzen-tsumo': {
    explanation:
      'Win on a tile you drew yourself, without claiming anyone else’s. Every win here has it.',
    example: '123m 456m 789p 555s 44m',
    short: '123m 789p 555s 44m',
  },
  riichi: {
    explanation:
      'When one tile would complete your hand, press Riichi and discard. Your hand is then locked until you win or the draws run out.',
    example: '123m 345p 678p 789s 99m',
    short: '123m 345p 789s 99m',
  },
  tanyao: {
    explanation:
      'Only tiles from 2 to 8: no 1s, no 9s and no honours.',
    example: '234m 345m 567p 678s 44s',
    short: '234m 567p 678s 44s',
  },
  'yakuhai-dragon': {
    explanation:
      'A triplet of a dragon. Each dragon triplet counts again.',
    example: '123m 456p 789s 777z 22p',
  },
  chanta: {
    explanation:
      'Every meld and the pair has a 1, a 9 or an honour, and at least one meld is a sequence.',
    example: '123s 789p 111m 789s 77z',
  },
  'sanshoku-doujun': {
    explanation:
      'The same sequence in all three suits.',
    example: '789p 789s 789m 234p 55s',
  },
  ittsu: {
    explanation:
      '123, 456 and 789 of one suit.',
    example: '123s 456s 789s 555m 22p',
  },
  toitoi: {
    explanation:
      'Four triplets and a pair, with no sequences.',
    example: '444m 999s 777m 555p 22s',
    beside: {
      yaku: 'suuankou',
      note: 'Here a four-triplet hand you draw yourself is always Suuankou instead: every triplet in it is concealed, and the yakuman stands alone. So Toitoi never appears in your results.',
    },
  },
  chiitoitsu: {
    explanation:
      'Seven different pairs, instead of melds and a pair.',
    example: '22s 77s 11p 55p 88p 44m 66z',
  },
  honitsu: {
    explanation:
      'Only one suit and honours, with at least one honour.',
    example: '123s 567s 999s 777z 66z',
  },
  chinitsu: {
    explanation:
      'Tiles of one suit only, with no honours.',
    example: '123s 567s 678s 999s 33s',
  },
  ippatsu: {
    explanation:
      'Win on your first draw after declaring Riichi. A Kan in between cancels it.',
    example: '123m 456m 789p 555s 44m',
  },
  haitei: {
    explanation:
      'Win on the last draw of the hand.',
    example: '123m 456m 789p 555s 44m',
  },
  rinshan: {
    explanation:
      'Win on the replacement tile you take after a Kan.',
    example: '123m 456m 789p 555s 44m',
  },
  iipeiko: {
    explanation:
      'The same sequence twice, in one suit.',
    example: '223344m 567p 789s 55p',
  },
  'double-riichi': {
    explanation:
      'Declare Riichi on your very first turn, with no Kan before it. Scored instead of Riichi.',
    example: '123m 345p 678p 789s 99m',
  },
  honroutou: {
    explanation:
      'Only 1s, 9s and honours. As Seven Pairs it comes with Chiitoitsu.',
    example: '11m 99m 11p 99p 11s 55z 77z',
  },
  'sanshoku-doukou': {
    explanation:
      'The same triplet in all three suits.',
    example: '333m 333p 333s 456m 99p',
  },
  'san-ankou': {
    explanation:
      'Three triplets made from your own draws. A closed Kan counts.',
    example: '111m 444p 777s 234m 99p',
  },
  shousangen: {
    explanation:
      'Two dragon triplets and a pair of the third dragon. The two triplets also score Yakuhai.',
    example: '666z 555z 77z 123m 456p',
  },
  junchan: {
    explanation:
      'Every meld and the pair has a 1 or a 9, and at least one meld is a sequence. Scored instead of Chanta.',
    example: '123m 789m 99m 123s 111p',
  },
  ryanpeiko: {
    explanation:
      'Two pairs of identical sequences. Scored instead of Iipeiko and Chiitoitsu.',
    example: '445566m 112233s 66z',
  },
  pinfu: {
    explanation:
      'Four sequences, a pair that scores nothing (not a dragon, your seat wind or the round wind), and a wait open at both ends.',
    example: '234m 567m 345p 678s 22p',
  },
  'yakuhai-seat-wind': {
    explanation:
      'A triplet of your own seat wind. The wind marked Seat above the table is yours. In the example it is East.',
    example: '111z 234m 456p 789s 55m',
  },
  'yakuhai-round-wind': {
    explanation:
      'A triplet of the round wind, which is always East here. If you sit East, an East triplet counts for both, 2 han.',
    example: '111z 234m 456p 789s 55m',
  },
  sankantsu: {
    explanation:
      'Three Kans in one hand.',
    example: '2222m 3333p 4444s 567m 99p',
  },
  tenhou: {
    explanation:
      'As East, complete your hand on the very first draw, with no Kan.',
    example: '123m 456m 789p 555s 44m',
  },
  suuankou: {
    explanation:
      'Four concealed triplets or Kans. A four-triplet hand you draw yourself is always this, so you will not see Toitoi here.',
    example: '444m 999s 333p 777m 22s',
  },
  daisangen: {
    explanation:
      'Triplets of all three dragons.',
    example: '555z 666z 777z 123m 99p',
  },
  chinroutou: {
    explanation:
      'Only 1s and 9s.',
    example: '111m 999m 999s 111p 99p',
  },
  ryuuiisou: {
    explanation:
      'Only the all-green tiles: 2, 3, 4, 6 and 8 of bamboo and the Green dragon. The dragon is not required.',
    example: '222s 234s 666s 888s 66z',
  },
  'chuuren-poutou': {
    explanation:
      'Nine Gates: 1112345678999 in one suit and any one more tile of it, with no Kan.',
    example: '1112345678999s 5s',
  },
  chiihou: {
    explanation:
      'Sitting South, West or North, complete your hand on the very first draw, with no Kan.',
    example: '123m 456m 789p 555s 44m',
  },
  'kokushi-musou': {
    explanation:
      'Thirteen Orphans: one of each 1, 9, wind and dragon, and a second of any one of them.',
    example: '19m 19p 19s 1234z 567z 7z',
  },
  shousuushii: {
    explanation:
      'Three wind triplets and a pair of the fourth wind.',
    example: '111z 222z 333z 44z 123m',
  },
  daisuushii: {
    explanation:
      'Triplets of all four winds.',
    example: '111z 222z 333z 444z 99p',
  },
  tsuuiisou: {
    explanation:
      'Winds and dragons only, as melds or as Seven Pairs.',
    example: '111z 222z 555z 666z 77z',
  },
  suukantsu: {
    explanation:
      'Four Kans in one hand.',
    example: '2222m 3333p 4444s 1111z 99p',
  },
};

/** An example as a hand: a group of four identical tiles is a closed Kan. */
export function exampleHand(notation: string): { concealed: TileKind[]; kans: TileKind[] } {
  const groups = notation.split(' ').map(parseTiles);
  const isKan = (group: TileKind[]) => group.length === 4 && new Set(group).size === 1;
  return {
    concealed: groups.filter((group) => !isKan(group)).flat(),
    kans: groups.filter(isKan).map((group) => group[0]!),
  };
}

/** The four winds in turn order, which is also the order dora runs through them. */
export const WIND_EXAMPLE = '1234z';

export const THIRTEEN_ORPHANS_EXAMPLE = '19m 19p 19s 1234z 567z 7z';

/** The dora example that shows the winds wrapping round, for levels that have them. */
export const WIND_DORA_EXAMPLE: readonly [indicator: TileKind, dora: TileKind] = ['4z', '1z'];

/** The example of a yaku that fits the level's hand. */
export function yakuExample(level: LevelConfig, id: YakuId): string {
  const entry = YAKU_REFERENCE[id];
  return (level.melds === 3 ? entry?.short : entry?.example) ?? '';
}

/** The example of a winning shape for a level, split into its groups. */
export function shapeExample(level: LevelConfig): string {
  return level.melds === 3 ? '345p 666s 789s 99p' : '123m 345p 666s 789s 99p';
}

/** A closed Kan as it is set down: the two middle tiles face down. */
export const KAN_EXAMPLE: TileKind = '7z';

export const SEVEN_PAIRS_EXAMPLE = '33m 88m 22p 66p 44s 99s 77z';

/** Indicators and the dora each one names, to show how the order runs. */
export const DORA_EXAMPLES: readonly (readonly [indicator: TileKind, dora: TileKind])[] = [
  ['3p', '4p'],
  ['9s', '1s'],
  ['7z', '5z'],
];
