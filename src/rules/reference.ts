/** What the reference panel says about each yaku. A level shows the ones on its list. */
import type { LevelConfig } from './levels';
import type { TileKind } from './tiles';
import type { YakuId } from './yaku';

export interface YakuReference {
  readonly explanation: string;
  /** A winning hand that has the yaku, in tile notation, split into its groups. */
  readonly example: string;
  /** The same for a level of three melds, where the yaku is on such a level. */
  readonly short?: string;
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
  },
  chiitoitsu: {
    explanation:
      'Seven different pairs, instead of melds and a pair.',
    example: '22s 77s 11p 55p 88p 44m 66z',
  },
  honitsu: {
    explanation:
      'Tiles of one suit, with at least one honour.',
    example: '123s 567s 999s 777z 66z',
  },
  chinitsu: {
    explanation:
      'Tiles of one suit only, with no honours.',
    example: '123s 567s 678s 999s 33s',
  },
};

/** The example of a yaku that fits the level's hand. */
export function yakuExample(level: LevelConfig, id: YakuId): string {
  const entry = YAKU_REFERENCE[id];
  return (level.melds === 3 ? entry?.short : entry?.example) ?? '';
}

/** The example of a winning shape for a level, split into its groups. */
export function shapeExample(level: LevelConfig): string {
  return level.melds === 3 ? '345p 666s 789s 99p' : '123m 345p 666s 789s 99p';
}

export const SEVEN_PAIRS_EXAMPLE = '33m 88m 22p 66p 44s 99s 77z';

/** Indicators and the dora each one names, to show how the order runs. */
export const DORA_EXAMPLES: readonly (readonly [indicator: TileKind, dora: TileKind])[] = [
  ['3p', '4p'],
  ['9s', '1s'],
  ['7z', '5z'],
];
