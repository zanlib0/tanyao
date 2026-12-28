import { describe, expect, test } from 'vitest';
import { getLevel, parseTiles, scoreHand, WIND_TILES, type Wind } from '../rules';
import { PREVIEW_CARD_ROWS } from './previewCardHand';

const hand = parseTiles(PREVIEW_CARD_ROWS.flat().join(''));

describe("the preview card's hand", () => {
  test('is 14 tiles', () => {
    expect(hand).toHaveLength(14);
  });

  // The picture marks no winning tile, so it must hold for any of them.
  test.each([...new Set(hand)])('scores only All Simples when %s wins it by Ron', (winningTile) => {
    for (const seat of Object.keys(WIND_TILES) as Wind[]) {
      const score = scoreHand({ concealed: hand }, winningTile, { selfDrawn: false, riichi: false, seat }, getLevel('riichi'))!;
      expect(score.yaku.map((yaku) => yaku.id)).toEqual(['tanyao']);
      expect(score.han).toBe(1);
    }
  });
});
