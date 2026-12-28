/** What each yaku is worth in an open hand, as the Junior and Family sheets have it. */
import { expect, test } from 'vitest';
import { getLevel, LEVELS } from './levels';
import { openHan, YAKU_RULES } from './scoring';
import type { YakuId } from './yaku';

const CLOSED_ONLY = null;

/** Han in an open hand. A yakuman counts as 14. */
const OPEN: Record<YakuId, number | null> = {
  'menzen-tsumo': CLOSED_ONLY,
  riichi: CLOSED_ONLY,
  tanyao: 1,
  'yakuhai-dragon': 1,
  chanta: 1,
  'sanshoku-doujun': 1,
  ittsu: 1,
  toitoi: 2,
  chiitoitsu: CLOSED_ONLY,
  honitsu: 2,
  chinitsu: 5,
  ippatsu: CLOSED_ONLY,
  haitei: 1,
  rinshan: 1,
  iipeiko: CLOSED_ONLY,
  'double-riichi': CLOSED_ONLY,
  honroutou: 2,
  'sanshoku-doukou': 2,
  'san-ankou': 2,
  shousangen: 2,
  junchan: 2,
  ryanpeiko: CLOSED_ONLY,
  tenhou: CLOSED_ONLY,
  suuankou: CLOSED_ONLY,
  daisangen: 14,
  chinroutou: 14,
  ryuuiisou: 14,
  'chuuren-poutou': CLOSED_ONLY,
  pinfu: CLOSED_ONLY,
  'yakuhai-seat-wind': 1,
  'yakuhai-round-wind': 1,
  sankantsu: 2,
  chiihou: CLOSED_ONLY,
  'kokushi-musou': CLOSED_ONLY,
  shousuushii: 14,
  daisuushii: 14,
  tsuuiisou: 14,
  suukantsu: 14,
};

test.each(LEVELS)('each yaku of $name has its open value', (level) => {
  for (const id of level.yaku) {
    expect([id, openHan(YAKU_RULES[id]!)]).toEqual([id, OPEN[id]]);
  }
});

test('every yaku with an open value is on some level', () => {
  expect([...getLevel('riichi').yaku].sort()).toEqual(Object.keys(OPEN).sort());
});
