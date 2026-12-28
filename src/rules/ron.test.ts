/**
 * Ron, section 5 of issue #1. Hands are worked by hand from the requirements;
 * payments are those of the standard chart, without rounding up to mangan.
 */
import { describe, expect, test } from 'vitest';
import { basePoints, explainPayment, ronPaymentFor } from './fu';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { scoreHand, type WinContext } from './scoring';
import type { TileKind } from './tiles';

const ron = (
  concealed: string,
  winningTile: TileKind,
  context: Partial<WinContext> = {},
  kans: TileKind[] = [],
) =>
  scoreHand(
    { concealed: parseTiles(concealed), kans },
    winningTile,
    { selfDrawn: false, riichi: false, seat: 'south', ...context },
    getLevel('riichi'),
  )!;

type Ron = Parameters<typeof ron>;
const ids = (...args: Ron) => ron(...args).yaku.map((yaku) => yaku.id);
const lines = (...args: Ron) => ron(...args).fu!.lines.map((line) => [line.fu, line.reason]);

/** What the discarder pays a South and an East player. */
const paid = (hand: string, tile: TileKind, context: Partial<WinContext> = {}) =>
  (['south', 'east'] as const).map((seat) => {
    const { payment } = ron(hand, tile, { ...context, seat });
    expect(payment).toEqual({ each: 0, fromDiscarder: payment.total, total: payment.total });
    return payment.total;
  });

const PINFU = '234m567m345p789s22p';
/** No yaku of its own. */
const PLAIN = '234m567m345p666s99p';

describe('fu', () => {
  test('Pinfu is a flat 30: 30 fu 1 han is 1000, or 1500 as East', () => {
    expect(ids(PINFU, '2m')).toEqual(['pinfu']);
    expect(lines(PINFU, '2m')).toEqual([[30, 'Pinfu by Ron']]);
    expect(ron(PINFU, '2m')).toMatchObject({ han: 1, fu: { sum: 30, total: 30 } });
    expect(paid(PINFU, '2m')).toEqual([1000, 1500]);
  });

  test('Seven Pairs is a flat 25: 2 han is 1600, or 2400 as East', () => {
    const hand = '2277s115588p44m66z';
    expect(lines(hand, '6z')).toEqual([[25, 'Seven Pairs']]);
    expect(ron(hand, '6z')).toMatchObject({ han: 2, fu: { total: 25 } });
    expect(paid(hand, '6z')).toEqual([1600, 2400]);
  });

  test('otherwise 20 base and 10 for the closed Ron, with no self-draw fu', () => {
    expect(lines(PLAIN, '2m', { riichi: true })).toEqual([
      [20, 'Base'],
      [10, 'Closed Ron'],
      [4, 'Concealed triplet of 6s'],
    ]);
    expect(ron(PLAIN, '2m', { riichi: true }).fu).toMatchObject({ sum: 34, total: 40 });
    expect(paid(PLAIN, '2m', { riichi: true })).toEqual([1300, 2000]);
  });

  test.each<[string, string, TileKind, number, string]>([
    ['2 for 2-8', PLAIN, '6s', 2, 'Triplet of 6s'],
    ['4 for a terminal', '234m567m345p999s88p', '9s', 4, 'Triplet of 9s'],
    ['4 for an honour', '234m567m345p333z88p', '3z', 4, 'Triplet of West winds'],
  ])('a triplet completed by the discard is %s', (_, hand, tile, fu, reason) => {
    expect(lines(hand, tile, { riichi: true })).toEqual([
      [20, 'Base'],
      [10, 'Closed Ron'],
      [fu, reason],
    ]);
  });

  test('Kans, pairs and waits count as for a self-draw', () => {
    expect(lines('234m567p345s55z', '3m', { riichi: true }, ['1m'])).toEqual([
      [20, 'Base'],
      [10, 'Closed Ron'],
      [32, 'Closed Kan of 1s'],
      [2, 'Dragon pair'],
      [2, 'Closed wait'],
    ]);
  });
});

describe('concealed triplets', () => {
  test('one completed by the discard does not count towards San Ankou', () => {
    const hand = '222m444p888s345s99p';
    expect(ids(hand, '2m', { riichi: true })).toEqual(['riichi']);
    // On the pair: 20 + 10 + 4 + 4 + 4 + 2 = 44, so 50 fu 2 han.
    expect(ids(hand, '9p')).toEqual(['san-ankou']);
    expect(ron(hand, '9p').fu).toMatchObject({ sum: 44, total: 50 });
    expect(paid(hand, '9p')).toEqual([3200, 4800]);
  });

  test('nor towards Suuankou, which leaves Toitoi and San Ankou: a mangan', () => {
    const hand = '444m777m333p999s22s';
    // 20 + 10 + 2 + 4 + 4 + 8 = 48, so 50 fu 4 han.
    expect(ids(hand, '4m').sort()).toEqual(['san-ankou', 'toitoi']);
    expect(ron(hand, '4m')).toMatchObject({ han: 4, limit: 'mangan', fu: { sum: 48, total: 50 } });
    expect(paid(hand, '4m')).toEqual([8000, 12000]);
  });

  test('Suuankou stands when the discard completes the pair: a yakuman', () => {
    const hand = '444m777m333p999s22s';
    expect(ids(hand, '2s')).toEqual(['suuankou']);
    expect(ron(hand, '2s').fu).toBeUndefined();
    expect(paid(hand, '2s')).toEqual([32000, 48000]);
  });
});

describe('yaku', () => {
  test.each(['east', 'south'] as const)('none that need a self-draw, as %s', (seat) => {
    const context = { haitei: true, rinshan: true, firstDraw: true, seat };
    expect(ids(PLAIN, '2m', { ...context, riichi: true })).toEqual(['riichi']);
    expect(ids(PLAIN, '2m', context)).toEqual([]);
  });

  test('Double Riichi, Ippatsu, dora and uradora count', () => {
    const context: Partial<WinContext> = {
      riichi: true,
      doubleRiichi: true,
      ippatsu: true,
      doraIndicators: ['8p'],
      uraIndicators: ['5s'],
    };
    const result = ron(PLAIN, '2m', context);
    expect(ids(PLAIN, '2m', context).sort()).toEqual(['double-riichi', 'ippatsu']);
    expect(result).toMatchObject({ dora: 2, uradora: 3, han: 8, limit: 'baiman' });
    expect(paid(PLAIN, '2m', context)).toEqual([16000, 24000]);
  });

  test('dora alone are not a yaku, and the hand is worth nothing', () => {
    const result = ron(PLAIN, '2m', { doraIndicators: ['8p'], uraIndicators: ['5s'] });
    expect(result).toMatchObject({ yaku: [], dora: 0, uradora: 0, han: 0, yakuWithoutSelfDraw: false });
    expect(result.fu).toBeUndefined();
    expect(result.payment.total).toBe(0);
  });

  test('a hand that is not complete has no score', () => {
    expect(ron('234m567m345p666s19p', '9p')).toBeNull();
  });
});

describe('the reading that pays most', () => {
  test('the group the discard completes may be a sequence, sparing a triplet', () => {
    // 2m ends 222 or 234; only the second leaves three concealed triplets.
    const hand = '222m234m444p888s99p';
    expect(ids(hand, '2m')).toEqual(['san-ankou']);
    // 20 + 10 + 4 + 4 + 4 = 42.
    expect(ron(hand, '2m').fu).toMatchObject({ sum: 42, total: 50 });
    expect(paid(hand, '2m')).toEqual([3200, 4800]);
  });

  test('sequences beat triplets that the discard opened', () => {
    // As a self-draw San Ankou wins; by Ron it is Pinfu and Iipeiko, 30 fu 2 han.
    const hand = '222333444m567p99s';
    expect(ids(hand, '2m').sort()).toEqual(['iipeiko', 'pinfu']);
    expect(paid(hand, '2m')).toEqual([2000, 2900]);
  });
});

describe('payment', () => {
  // The standard chart: what a discarder pays another player, and East.
  test.each<[number, number, number, number]>([
    [25, 2, 1600, 2400],
    [25, 3, 3200, 4800],
    [25, 4, 6400, 9600],
    [30, 1, 1000, 1500],
    [30, 2, 2000, 2900],
    [30, 3, 3900, 5800],
    [30, 4, 7700, 11600],
    [40, 1, 1300, 2000],
    [40, 2, 2600, 3900],
    [40, 3, 5200, 7700],
    [40, 4, 8000, 12000],
    [50, 1, 1600, 2400],
    [50, 2, 3200, 4800],
    [50, 3, 6400, 9600],
    [60, 1, 2000, 2900],
    [60, 2, 3900, 5800],
    [60, 3, 7700, 11600],
    [70, 1, 2300, 3400],
    [70, 2, 4500, 6800],
    [70, 3, 8000, 12000],
    [30, 5, 8000, 12000],
    [30, 6, 12000, 18000],
    [30, 8, 16000, 24000],
    [30, 11, 24000, 36000],
    [30, 13, 32000, 48000],
  ])('%i fu %i han pays by the chart', (fu, han, other, east) => {
    const { points } = basePoints(fu, han, 0);
    expect(ronPaymentFor(points, 'east').total).toBe(east);
    for (const seat of ['south', 'west', 'north'] as const) {
      expect(ronPaymentFor(points, seat).total).toBe(other);
    }
  });

  test('30 fu 4 han is not rounded up to mangan', () => {
    const context: Partial<WinContext> = { riichi: true, doraIndicators: ['1p'] };
    expect(ron(PINFU, '2m', context)).toMatchObject({ han: 4, limit: null });
    expect(paid(PINFU, '2m', context)).toEqual([7700, 11600]);
  });

  test('several yakuman add up', () => {
    // Daisuushii and Tsuuiisou; the discard's triplet rules out Suuankou.
    expect(ids('111222333444z55z', '1z').sort()).toEqual(['daisuushii', 'tsuuiisou']);
    expect(paid('111222333444z55z', '1z')).toEqual([64000, 96000]);
  });

  test('in words', () => {
    const words = (seat: 'east' | 'south') => explainPayment(ron(PINFU, '2m', { seat }), seat);
    expect(words('south')).toEqual([
      '30 fu doubled 3 times: 240',
      'Discarder pays 4 times: 960, rounded up to 1000',
    ]);
    expect(words('east')[1]).toBe('Discarder pays 6 times: 1440, rounded up to 1500');
  });
});

describe('on the han table', () => {
  const family = getLevel('family');

  test.each([
    // Tanyao; with Iipeiko; a yakuman.
    ['234m567m345p666s55p', '2m', 1, 900],
    ['223344m567m345p55p', '2m', 2, 1500],
    ['555z666z777z123m99p', '1m', 14, 24000],
  ] as const)('the discarder pays all three shares of %s', (hand, tile, han, total) => {
    const score = scoreHand(
      { concealed: parseTiles(hand) },
      tile,
      { selfDrawn: false, riichi: false, seat: 'east' },
      family,
    )!;
    expect(score.han).toBe(han);
    expect(score.payment).toEqual({ each: 0, fromDiscarder: total, total });
  });
});
