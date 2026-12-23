import { describe, expect, test } from 'vitest';
import { getLevel, type LevelConfig } from './levels';
import { parseTiles } from './notation';
import { pointsForHan, scoreHand, YAKU_RULES, type WinContext, type YakuTable } from './scoring';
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
    expect(result.yaku).toEqual([{ id: 'menzen-tsumo', name: 'Menzen Tsumo', han: 1 }]);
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
    expect(result.yaku).toEqual([{ id: 'tanyao', name: 'Twice', han: 4 }]);
  });
});

test('the han table', () => {
  const table = [0, 300, 500, 1000, 2000, 2000, 3000, 3000, 4000, 4000, 4000, 6000, 6000, 6000, 8000];
  expect(table.map((_, han) => pointsForHan(han))).toEqual(table);
  expect(pointsForHan(28)).toBe(8000);
});
