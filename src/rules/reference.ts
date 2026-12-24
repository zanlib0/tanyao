/** What the reference panel says about each yaku. A level shows the ones on its list. */
import type { LevelConfig } from './levels';
import type { YakuId } from './yaku';

export interface YakuReference {
  readonly explanation: string;
  /** A winning hand that has the yaku, in tile notation, split into its groups. */
  readonly example: string;
}

export const YAKU_REFERENCE: Readonly<Partial<Record<YakuId, YakuReference>>> = {
  'menzen-tsumo': {
    explanation:
      'Win on a tile you drew yourself, without claiming anyone else’s. Every win here has it.',
    example: '123m 789p 555s 44m',
  },
  riichi: {
    explanation:
      'When one tile would complete your hand, press Riichi and discard. Your hand is then locked until you win or the draws run out.',
    example: '123m 345p 789s 99m',
  },
  tanyao: {
    explanation: 'Only tiles from 2 to 8: no 1s and no 9s.',
    example: '234m 567p 678s 44s',
  },
};

/** The example of a winning shape for a level, split into its groups. */
export function shapeExample(level: LevelConfig): string {
  return level.melds === 3 ? '345p 666s 789s 99p' : '123m 345p 666s 789s 99p';
}
