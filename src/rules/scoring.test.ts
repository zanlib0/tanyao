import { describe, expect, test } from 'vitest';
import { getLevel, type LevelConfig } from './levels';
import { parseTiles } from './notation';
import { pointsForHan, scoreHand, YAKU_RULES, type Score, type YakuTable, type WinContext } from './scoring';
import type { TileKind } from './tiles';

const baby = getLevel('baby');

const score = (
  concealed: string,
  winningTile: TileKind,
  context: Partial<WinContext> = {},
  level: LevelConfig = baby,
  rules?: YakuTable,
) =>
  scoreHand(
    { concealed: parseTiles(concealed) },
    winningTile,
    { selfDrawn: true, riichi: false, ...context },
    level,
    rules,
  );

const ids = (result: ReturnType<typeof score>) => result!.yaku.map((yaku) => yaku.id);

describe('Baby yaku', () => {
  test("the sheet's 345p666s789s99p has terminals, so only Menzen Tsumo", () => {
    const result = score('345p666s789s99p', '9p')!;
    expect(result.yaku).toEqual([{ id: 'menzen-tsumo', name: 'Menzen Tsumo', han: 1, times: 1 }]);
    expect(result.payment).toEqual({ each: 300, total: 900 });
    expect(result.yakuWithoutSelfDraw).toBe(false);
  });

  test("the sheet's 234678s333p77p is Tanyao", () => {
    const result = score('234678s333p77p', '3p')!;
    expect(ids(result)).toEqual(['menzen-tsumo', 'tanyao']);
    expect(result.han).toBe(2);
    expect(result.payment).toEqual({ each: 500, total: 1500 });
    expect(result.yakuWithoutSelfDraw).toBe(true);
  });

  test('Riichi, Menzen Tsumo and Tanyao are 3 han, 1000 each', () => {
    const result = score('234678s333p77p', '7p', { riichi: true })!;
    expect(ids(result)).toEqual(['menzen-tsumo', 'riichi', 'tanyao']);
    expect(result.han).toBe(3);
    expect(result.payment).toEqual({ each: 1000, total: 3000 });
  });

  test('Riichi alone would still be a yaku without self-draw', () => {
    expect(score('345p666s789s99p', '9p', { riichi: true })!.yakuWithoutSelfDraw).toBe(true);
  });

  test('a 1 or a 9 anywhere rules out Tanyao', () => {
    expect(ids(score('123m345p666s88s', '8s'))).toEqual(['menzen-tsumo']);
  });

  test('an incomplete hand scores nothing', () => {
    expect(score('345p666s789s19p', '9p')).toBeNull();
    expect(score('345p666s789s99p', '1m')).toBeNull();
  });

  test('only yaku on the level list count', () => {
    const level = { ...baby, yaku: ['menzen-tsumo' as const] };
    expect(ids(score('234678s333p77p', '3p', { riichi: true }, level))).toEqual(['menzen-tsumo']);
  });
});

describe('choosing among readings', () => {
  // 111222333m is three triplets or three sequences.
  const hand = '111222333m99p';
  const rules: YakuTable = {
    ...YAKU_RULES,
    tanyao: {
      name: 'Sequences',
      han: 3,
      check: ({ win }) => win.shape === 'standard' && win.melds.every((m) => m.type === 'sequence'),
    },
  };

  test('the highest-scoring reading is used', () => {
    const result = score(hand, '1m', {}, baby, rules)!;
    expect(result.han).toBe(4);
    expect(result.reading).toMatchObject({ shape: 'standard', melds: [{ type: 'sequence' }, {}, {}] });
  });

  test('a yaku removes those it replaces, and may count more than once', () => {
    const replacing: YakuTable = {
      ...YAKU_RULES,
      tanyao: { name: 'Twice', han: 2, replaces: ['menzen-tsumo'], check: () => 2 },
    };
    const result = score(hand, '1m', {}, baby, replacing)!;
    expect(result.yaku).toEqual([{ id: 'tanyao', name: 'Twice', han: 4, times: 2 }]);
  });
});

test('the han table', () => {
  const table = [0, 300, 500, 1000, 2000, 2000, 3000, 3000, 4000, 4000, 4000, 6000, 6000, 6000, 8000];
  expect(table.map((_, han) => pointsForHan(han))).toEqual(table);
  expect(pointsForHan(28)).toBe(8000);
});

describe('Junior yaku', () => {
  const junior = getLevel('junior');
  const at = (hand: string, winning: TileKind, context: Partial<WinContext> = {}) =>
    score(hand, winning, context, junior)!;
  const han = (result: Score) => Object.fromEntries(result.yaku.map((y) => [y.id, y.han]));
  const tsumo = { 'menzen-tsumo': 1 };

  test.each<[string, string, TileKind, Record<string, number>]>([
    ['Tanyao', '234678s333p678m77p', '7p', { tanyao: 1 }],
    ['Chanta', '123s789p111m789s77z', '7z', { chanta: 2 }],
    ['Sanshoku Doujun', '789p789s789m234p55s', '5s', { 'sanshoku-doujun': 2 }],
    ['Ittsu', '123456789s555m22p', '2p', { ittsu: 2 }],
    ['Toitoi', '444m999s777m555p22s', '2s', { toitoi: 2 }],
    ['Chiitoitsu', '2277s115588p44m66z', '6z', { chiitoitsu: 2 }],
    // The green dragon triplet of the pair is not there: red is a triplet, green the pair.
    ['Honitsu', '123567999s77766z', '6z', { honitsu: 3, 'yakuhai-dragon': 1 }],
    ['Chinitsu', '12356677899933s', '3s', { chinitsu: 6 }],
  ])('%s', (_, hand, winning, expected) => {
    expect(han(at(hand, winning))).toEqual({ ...tsumo, ...expected });
  });

  test.each<[string, string, TileKind, string]>([
    ['a group with no terminal or honour', '123s789p111m456s77z', '7z', 'chanta'],
    ['no sequence', '111s999p111m999s77z', '7z', 'chanta'],
    ['the third sequence a number off', '789p789s678m234p55s', '5s', 'sanshoku-doujun'],
    ['456 in another suit', '123789s456m555m22p', '2p', 'ittsu'],
    ['one sequence', '444m999s777m456p22s', '2s', 'toitoi'],
    ['two suits', '123567999s123p66z', '6z', 'honitsu'],
    ['an honour', '123567999s55566z', '6z', 'chinitsu'],
    ['no honour', '12356677899933s', '3s', 'honitsu'],
  ])('near miss: %s', (_, hand, winning, id) => {
    expect(ids(at(hand, winning))).not.toContain(id);
  });

  test('four of a kind is not two pairs', () => {
    expect(score('2222s115588p44m66z', '6z', {}, junior)).toBeNull();
  });

  test('three dragon triplets score three Yakuhai, not Daisangen', () => {
    const result = at('555666777z234m55p', '5p');
    expect(han(result)).toEqual({ ...tsumo, 'yakuhai-dragon': 3 });
    expect(result.han).toBe(4);
  });

  test('of two readings the one scoring more is used', () => {
    // As triplets: Honitsu. As 123 three times: Honitsu and Chanta.
    const result = at('111222333789m77z', '7z');
    expect(han(result)).toEqual({ ...tsumo, honitsu: 3, chanta: 2 });
    expect(result.reading).toMatchObject({ shape: 'standard' });
    expect(result.han).toBe(6);
  });

  test('seven pairs beats a reading as melds that scores less', () => {
    const result = at('223344m667788p55s', '5s');
    expect(result.reading.shape).toBe('seven-pairs');
    expect(han(result)).toEqual({ ...tsumo, tanyao: 1, chiitoitsu: 2 });
  });

  test('each matching tile is a han of dora, once per indicator', () => {
    // Indicator 2p names 3p, held three times; 6p names 7p, held twice.
    const result = at('234678s333p678m77p', '7p', { doraIndicators: ['2p'] });
    expect(result).toMatchObject({ dora: 3, uradora: 0, han: 5 });
    expect(result.payment).toEqual({ each: 2000, total: 6000 });
  });

  test('uradora count only after Riichi', () => {
    const context = { doraIndicators: ['2p'], uraIndicators: ['6p'] } as const;
    expect(at('234678s333p678m77p', '7p', context)).toMatchObject({ dora: 3, uradora: 0 });
    expect(at('234678s333p678m77p', '7p', { ...context, riichi: true })).toMatchObject({
      dora: 3,
      uradora: 2,
      han: 8,
    });
  });

  test('dora are not yaku', () => {
    const result = at('123789s555m456p99p', '9p', { doraIndicators: ['4m'] });
    expect(result.dora).toBe(3);
    expect(ids(result)).toEqual(['menzen-tsumo']);
    expect(result.yakuWithoutSelfDraw).toBe(false);
  });
});
