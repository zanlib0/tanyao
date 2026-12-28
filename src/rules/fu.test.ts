/** Fu, section 5 of issue #1. Expected values are worked from the requirements. */
import { describe, expect, test } from 'vitest';
import { basePoints, explainPayment, explainWorth, paymentFor, roundUp, worthOf } from './fu';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { scoreHand, YAKU_RULES, type WinContext, type YakuTable } from './scoring';
import type { TileKind, Wind } from './tiles';

const level = getLevel('riichi');

const score = (
  concealed: string,
  winningTile: TileKind,
  context: Partial<WinContext> = {},
  kans: TileKind[] = [],
  rules?: YakuTable,
) =>
  scoreHand(
    { concealed: parseTiles(concealed), kans },
    winningTile,
    { selfDrawn: true, riichi: false, seat: 'south', ...context },
    level,
    rules,
  )!;

const fuOf = (...args: Parameters<typeof score>) => score(...args).fu!;
const lines = (...args: Parameters<typeof score>) => fuOf(...args).lines.map((l) => [l.fu, l.reason]);

// Tsumo and Tanyao, with one simple concealed triplet: 20 + 2 + 4 = 26, so 30.
const THIRTY = '234m567m345p666s88p';

describe('the cases the requirements name', () => {
  test('Pinfu drawn yourself is a flat 20 fu', () => {
    const result = score('234m567m345p789s22p', '2m');
    expect(result.fu).toMatchObject({ sum: 20, total: 20 });
    expect(result.fu!.lines).toHaveLength(1);
    expect(result.payment).toEqual({ fromEast: 700, each: 400, total: 1500 });
  });

  test('Seven Pairs is a flat 25, not rounded', () => {
    const result = score('2277s115588p44m66z', '6z');
    expect(result.fu).toMatchObject({ sum: 25, total: 25 });
    expect(result.fu!.lines).toHaveLength(1);
    expect(result).toMatchObject({ han: 3, base: 800 });
    expect(result.payment).toEqual({ fromEast: 1600, each: 800, total: 3200 });
  });

  test('30 fu 2 han: 500/1000 for others, 1000 each for East', () => {
    expect(score(THIRTY, '2m')).toMatchObject({ han: 2, fu: { sum: 26, total: 30 } });
    expect(score(THIRTY, '2m').payment).toEqual({ fromEast: 1000, each: 500, total: 2000 });
    expect(score(THIRTY, '2m', { seat: 'east' }).payment).toEqual({ each: 1000, total: 3000 });
  });

  test('30 fu 4 han is not rounded up to mangan: 2000/3900', () => {
    const result = score(THIRTY, '2m', { doraIndicators: ['7p'] });
    expect(result).toMatchObject({ han: 4, limit: null, fu: { total: 30 } });
    expect(result.payment).toEqual({ fromEast: 3900, each: 2000, total: 7900 });
  });

  test('40 fu 4 han is mangan: 2000/4000', () => {
    const result = score('234m567m111s444p88s', '2m', { doraIndicators: ['3p'] });
    expect(result).toMatchObject({ han: 4, limit: 'mangan', base: 2000, fu: { sum: 34, total: 40 } });
    expect(result.payment).toEqual({ fromEast: 4000, each: 2000, total: 8000 });
  });

  test('a yakuman pays East 16000 from each, and several add up', () => {
    const one = score('444m999s333p777m22s', '2s', { seat: 'east' });
    expect(one.payment).toEqual({ each: 16000, total: 48000 });
    expect(one).toMatchObject({ han: 0, base: 8000, limit: 'yakuman' });
    expect(one.fu).toBeUndefined();
    const two = score('111z222z333z444z99p', '9p', { seat: 'north' });
    expect(two.payment).toEqual({ fromEast: 32000, each: 16000, total: 64000 });
  });

  test('a closed Kan of terminals is 32 fu, of simples 16', () => {
    const hand = '234m567p345s99s';
    expect(lines(hand, '2m', {}, ['1m'])).toContainEqual([32, 'Closed Kan of 1s']);
    expect(lines('123m567p345s99s', '1m', {}, ['2m'])).toContainEqual([16, 'Closed Kan of 2s']);
  });

  test('a pair of both winds is 4 fu, of one wind or a dragon 2', () => {
    const hand = (pair: string) => `234m567m345p666s${pair}`;
    expect(lines(hand('11z'), '2m', { seat: 'east' })).toContainEqual([
      4,
      'Seat and round wind pair',
    ]);
    expect(lines(hand('11z'), '2m')).toContainEqual([2, 'Round wind pair']);
    expect(lines(hand('22z'), '2m')).toContainEqual([2, 'Seat wind pair']);
    expect(lines(hand('77z'), '2m')).toContainEqual([2, 'Dragon pair']);
    expect(fuOf(hand('33z'), '2m').sum).toBe(26);
  });
});

describe('waits, judged from the group the winning tile completes', () => {
  // A dragon pair keeps Pinfu out of it.
  test.each<[string, string, TileKind, number]>([
    ['two-sided', '234m567m345p789s55z', '2m', 0],
    ['closed', '234m567m345p789s55z', '3m', 2],
    ['edge, a 3 onto 1-2', '123m567m345p789s55z', '3m', 2],
    ['edge, a 7 onto 8-9', '789m234m345p678s55z', '7m', 2],
    ['two-sided, a 1 onto 2-3', '123m567m345p789s55z', '1m', 0],
    ['single, on the pair', '234m567m345p789s55z', '5z', 2],
  ])('%s', (_, hand, winning, wait) => {
    // Base 20, self-draw 2, pair of dragons 2.
    expect(fuOf(hand, winning).sum).toBe(24 + wait);
  });

  test('a triplet finished by the winning tile adds no wait fu', () => {
    expect(lines('234m567m345p666s55z', '6s')).toEqual([
      [20, 'Base'],
      [2, 'Self-draw'],
      [4, 'Concealed triplet of 6s'],
      [2, 'Dragon pair'],
    ]);
  });

  test('a triplet of honours is 8 fu', () => {
    expect(lines('234m567m345p333z88s', '2m')).toContainEqual([8, 'Concealed triplet of West winds']);
    expect(lines('234m567m345p999s88s', '2m')).toContainEqual([8, 'Concealed triplet of 9s']);
  });
});

describe('the reading with the most points', () => {
  test('of two with the same han, the one with more fu', () => {
    // As sequences Pinfu and Iipeiko at 20 fu; as triplets San Ankou at 40.
    const result = score('222333444m567p99s', '2m');
    expect(result.yaku.map((y) => y.id)).toEqual(['menzen-tsumo', 'san-ankou']);
    expect(result.fu!.total).toBe(40);
    expect(result.payment).toEqual({ fromEast: 2600, each: 1300, total: 5200 });
  });

  test('points come before han', () => {
    const triplets: YakuTable['tanyao'] = {
      name: 'Triplets',
      han: 2,
      check: ({ win }) => win.shape === 'standard' && win.melds.every((m) => m.type === 'triplet'),
    };
    const sequences: YakuTable['pinfu'] = {
      name: 'Flat twenty',
      han: 3,
      check: ({ win }) => win.shape === 'standard' && win.melds.some((m) => m.type === 'sequence'),
    };
    const rules = { ...YAKU_RULES, 'menzen-tsumo': undefined, 'san-ankou': undefined, suuankou: undefined, chanta: undefined, junchan: undefined, iipeiko: undefined, toitoi: undefined, tanyao: triplets, pinfu: sequences };
    // Triplets: 50 fu, 2 han, 800 base. Sequences: 20 fu, 3 han, 640 base.
    const result = score('111222333m999p11z', '1m', {}, [], rules);
    expect(result).toMatchObject({ han: 2, base: 800, fu: { total: 50 } });
  });
});

describe('limits and payments', () => {
  test.each<[number, number, number, string | null]>([
    [30, 4, 1920, null],
    [60, 3, 1920, null],
    [70, 3, 2000, 'mangan'],
    [40, 4, 2000, 'mangan'],
    [30, 5, 2000, 'mangan'],
    [20, 6, 3000, 'haneman'],
    [30, 7, 3000, 'haneman'],
    [30, 8, 4000, 'baiman'],
    [30, 10, 4000, 'baiman'],
    [30, 11, 6000, 'sanbaiman'],
    [30, 12, 6000, 'sanbaiman'],
    [30, 13, 8000, 'yakuman'],
    [30, 20, 8000, 'yakuman'],
  ])('%i fu %i han', (fu, han, points, limit) => {
    expect(basePoints(fu, han, 0)).toEqual({ points, limit });
  });

  // The standard chart: what East pays each way, and what the others pay.
  test.each<[number, number, number, number, number]>([
    // fu, han, East's own win (each), else: from East, from each other
    [20, 2, 700, 700, 400],
    [20, 3, 1300, 1300, 700],
    [20, 4, 2600, 2600, 1300],
    [25, 3, 1600, 1600, 800],
    [25, 4, 3200, 3200, 1600],
    [30, 1, 500, 500, 300],
    [30, 2, 1000, 1000, 500],
    [30, 3, 2000, 2000, 1000],
    [30, 4, 3900, 3900, 2000],
    [40, 1, 700, 700, 400],
    [40, 2, 1300, 1300, 700],
    [40, 3, 2600, 2600, 1300],
    [40, 4, 4000, 4000, 2000],
    [50, 1, 800, 800, 400],
    [50, 2, 1600, 1600, 800],
    [50, 3, 3200, 3200, 1600],
    [60, 3, 3900, 3900, 2000],
    [70, 3, 4000, 4000, 2000],
  ])('%i fu %i han pays by the chart', (fu, han, dealer, fromEast, other) => {
    const { points } = basePoints(fu, han, 0);
    expect(paymentFor(points, 'east')).toEqual({ each: dealer, total: 3 * dealer });
    for (const seat of ['south', 'west', 'north'] satisfies Wind[]) {
      expect(paymentFor(points, seat)).toEqual({ fromEast, each: other, total: fromEast + 2 * other });
    }
  });

  test('levels 1-3 carry no fu', () => {
    const result = scoreHand(
      { concealed: parseTiles(THIRTY) },
      '2m',
      { selfDrawn: true, riichi: false, seat: 'south' },
      getLevel('family'),
    )!;
    expect(result.fu).toBeUndefined();
    expect(result.payment).toEqual({ each: 500, total: 1500 });
  });
});

describe('the payment in words', () => {
  const words = (seat: Wind, ...args: Parameters<typeof score>) =>
    explainPayment(score(...args), seat).join(' ');

  test('doubling, then who pays', () => {
    const told = words('south', THIRTY, '2m');
    expect(told).toContain('30 fu doubled 4 times');
    expect(told).toContain('480');
    expect(told).toContain('East pays double: 960, rounded up to 1000');
    expect(told).toContain('Others pay 480, rounded up to 500');
    expect(words('east', THIRTY, '2m', { seat: 'east' })).toContain('Each pays double');
  });

  test('a limit, and a yakuman', () => {
    expect(words('south', '234m567m111s444p88s', '2m', { doraIndicators: ['3p'] })).toContain('mangan');
    expect(words('south', THIRTY, '2m', { doraIndicators: ['7p', '7p', '7p'] })).toContain(
      'Baiman, 8 han',
    );
    expect(words('south', '111z222z333z444z99p', '9p')).toContain('2 yakuman');
  });
});

describe('what a hand is worth', () => {
  const steps = (seat: Wind, ...[hand, tile, context]: Parameters<typeof score>) =>
    explainWorth(score(hand, tile, { ...context, seat }), seat);

  test('is the Ron amount, by self-draw too', () => {
    const mangan = ['234m567m111s444p88s', '2m', { doraIndicators: ['3p'] }] as const;
    expect(score(mangan[0], mangan[1], { ...mangan[2], seat: 'south' }).worth).toBe(8000);
    expect(score(mangan[0], mangan[1], { ...mangan[2], seat: 'east' }).worth).toBe(12000);
    expect(score(THIRTY, '2m', { seat: 'south' })).toMatchObject({ worth: 2000, payment: { total: 2000 } });
    expect(score(THIRTY, '2m', { seat: 'south', selfDrawn: false }).worth).toBe(
      score(THIRTY, '2m', { seat: 'south', selfDrawn: false }).payment.total,
    );
  });

  test('is what a self-draw splits: half and two quarters, or thirds for East, each rounded up', () => {
    for (const fu of [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110]) {
      for (let han = 1; han <= 13; han++) {
        const base = basePoints(fu, han, 0).points;
        const worth = worthOf(base, 'south');
        expect(paymentFor(base, 'south')).toMatchObject({ fromEast: roundUp(worth / 2), each: roundUp(worth / 4) });
        expect(paymentFor(base, 'east').each).toBe(roundUp(worthOf(base, 'east') / 3));
      }
    }
  });

  test('in words: the worth, then only the shares that are rounded up', () => {
    expect(steps('south', THIRTY, '2m')).toEqual(['30 fu doubled 4 times: 480', '4 times that: 1,920, rounded up to 2,000']);
    expect(steps('east', THIRTY, '2m')).toEqual([
      '30 fu doubled 4 times: 480',
      '6 times that, as East: 2,880, rounded up to 2,900',
      'Each pays a third, rounded up to 1,000',
    ]);
    // One dora more: 3,900, of which 4,000 is collected.
    expect(steps('south', THIRTY, '2m', { doraIndicators: ['1m'] }).slice(2)).toEqual([
      'East pays half: 1,950, rounded up to 2,000',
      'Others pay a quarter: 975, rounded up to 1,000',
    ]);
  });

  test('in words: a limit and a yakuman are the worth at once', () => {
    expect(steps('south', THIRTY, '2m', { doraIndicators: ['7p', '7p', '7p'] })).toEqual(['Baiman, 8 han: 16,000']);
    expect(steps('east', '111z222z333z444z99p', '9p')).toEqual(['2 yakuman, as East: 96,000']);
  });
});
