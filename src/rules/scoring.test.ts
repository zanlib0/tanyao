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
    expect(result.yaku).toEqual([{ id: 'menzen-tsumo', name: 'Fully Concealed Hand', han: 1, times: 1, yakuman: false }]);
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
    expect(result.yaku).toEqual([{ id: 'tanyao', name: 'Twice', han: 4, times: 2, yakuman: false }]);
  });
});

test('the han table', () => {
  // What the hand is worth, from no han to 14.
  const table = [0, 900, 1500, 3000, 6000, 6000, 9000, 9000, 12000, 12000, 12000, 18000, 18000, 18000, 24000];
  expect(table.map((_, han) => pointsForHan(han))).toEqual(table);
  expect(pointsForHan(28)).toBe(24000);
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
    // The red dragon triplet is also Yakuhai.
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

describe('Family yaku', () => {
  const family = getLevel('family');
  const at = (hand: string, winning: TileKind, context: Partial<WinContext> = {}) =>
    score(hand, winning, context, family)!;
  const han = (result: Score) => Object.fromEntries(result.yaku.map((y) => [y.id, y.han]));
  const tsumo = { 'menzen-tsumo': 1 };
  // Nothing but Menzen Tsumo on its own.
  const PLAIN = '123m456m789p555s44m';

  test.each<[string, string, TileKind, Partial<WinContext>, Record<string, number>]>([
    ['Ippatsu', PLAIN, '4m', { riichi: true, ippatsu: true }, { riichi: 1, ippatsu: 1 }],
    ['Haitei', PLAIN, '4m', { haitei: true }, { haitei: 1 }],
    ['Rinshan Kaihou', PLAIN, '4m', { rinshan: true }, { rinshan: 1 }],
    ['Double Riichi', PLAIN, '4m', { riichi: true, doubleRiichi: true }, { 'double-riichi': 2 }],
    ['Iipeiko', '112233m456p789s55p', '5p', {}, { iipeiko: 1 }],
    [
      'Sanshoku Doukou',
      '333m333p333s456m99p',
      '9p',
      {},
      { 'sanshoku-doukou': 2, 'san-ankou': 2 },
    ],
    ['San Ankou', '111m444p777s234m99p', '9p', {}, { 'san-ankou': 2 }],
    ['Shousangen', '666555z77z123m456p', '4p', {}, { shousangen: 2, 'yakuhai-dragon': 2 }],
    ['Honroutou as seven pairs', '1199m1199p11s6677z', '7z', {}, { chiitoitsu: 2, honroutou: 2 }],
    ['Junchan', '12378999m123s111p', '1p', {}, { junchan: 3 }],
    ['Ryanpeiko', '445566m112233s66z', '6z', {}, { ryanpeiko: 3 }],
  ])('%s', (_, hand, winning, context, expected) => {
    expect(han(at(hand, winning, context))).toEqual({ ...tsumo, ...expected });
  });

  test.each<[string, string, TileKind, Partial<WinContext>, string]>([
    ['not the first draw after Riichi', PLAIN, '4m', { riichi: true }, 'ippatsu'],
    ['draws still left', PLAIN, '4m', {}, 'haitei'],
    ['a tile from the wall', PLAIN, '4m', {}, 'rinshan'],
    ['Riichi later than the first turn', PLAIN, '4m', { riichi: true }, 'double-riichi'],
    ['the same sequence in two suits', '123m123p456p789s55p', '5p', {}, 'iipeiko'],
    ['the third triplet a number off', '333m333p444s456m99p', '9p', {}, 'sanshoku-doukou'],
    ['two triplets', '111m444p234s234m99p', '9p', {}, 'san-ankou'],
    ['no dragon pair', '123m456p555666z44s', '4s', {}, 'shousangen'],
    ['a pair of 2s', '1199m1199p1122s66z', '6z', {}, 'honroutou'],
    ['an honour in place of a terminal', '12378999m123s777z', '7z', {}, 'junchan'],
    ['one pair of identical sequences', '445566m123s456s66z', '6z', {}, 'ryanpeiko'],
    ['not the first draw', PLAIN, '4m', { seat: 'east' }, 'tenhou'],
    ['not East', PLAIN, '4m', { firstDraw: true, seat: 'south' }, 'tenhou'],
    ['a sequence among the triplets', '444m999s333p234m22s', '2s', {}, 'suuankou'],
    ['one dragon as the pair', '555666z77z123m456p', '4p', {}, 'daisangen'],
    ['an honour among the terminals', '111m99m999s111p777z', '9m', {}, 'chinroutou'],
    ['a 7 of bamboo', '222234666777s66z', '6z', {}, 'ryuuiisou'],
    ['only two 1s', '11223345678999p', '9p', {}, 'chuuren-poutou'],
  ])('near miss: %s', (_, hand, winning, context, id) => {
    expect(ids(at(hand, winning, context))).not.toContain(id);
  });

  test.each<[string, string, TileKind, Partial<WinContext>, string]>([
    ['won from a discard', PLAIN, '4m', { selfDrawn: false }, 'menzen-tsumo'],
    ['Riichi never declared', PLAIN, '4m', {}, 'riichi'],
    ['a pair of dragons only', '123m456m789p555s77z', '7z', {}, 'yakuhai-dragon'],
    ['melds and a pair', PLAIN, '4m', {}, 'chiitoitsu'],
  ])('near miss: %s', (_, hand, winning, context, id) => {
    expect(ids(at(hand, winning, context))).not.toContain(id);
  });

  test.each<[string, string, TileKind, Partial<WinContext>, string[]]>([
    ['Tenhou', PLAIN, '4m', { firstDraw: true, seat: 'east' }, ['tenhou']],
    ['Suuankou', '444m999s333p777m22s', '2s', {}, ['suuankou']],
    ['Daisangen', '555666777z123m99p', '9p', {}, ['daisangen']],
    ['Chinroutou', '11199m999s111999p', '9m', {}, ['suuankou', 'chinroutou']],
    ['Ryuuiisou', '222234666888s66z', '6z', {}, ['ryuuiisou']],
    ['Ryuuiisou without the dragon', '222234666888s33s', '3s', {}, ['ryuuiisou']],
    ['Nine Gates', '11123456789995p', '5p', {}, ['chuuren-poutou']],
    ['Nine Gates on another wait', '11123456789991p', '1p', {}, ['chuuren-poutou']],
  ])('%s', (_, hand, winning, context, expected) => {
    const result = at(hand, winning, { ...context, doraIndicators: ['8p'], riichi: true });
    // A yakuman stands alone: no ordinary yaku and no dora.
    expect(ids(result)).toEqual(expected);
    expect(result).toMatchObject({ yakuman: expected.length, han: 14, dora: 0, uradora: 0 });
    expect(result.payment).toEqual({ each: 8000, total: 24000 });
  });

  test('an ordinary hand is no yakuman', () => {
    expect(at(PLAIN, '4m').yakuman).toBe(0);
  });

  test('a closed Kan counts as a concealed triplet', () => {
    const kan = scoreHand(
      { concealed: parseTiles('444p777s234m99p'), kans: ['1m'] },
      '9p',
      { selfDrawn: true, riichi: false },
      family,
    )!;
    expect(ids(kan)).toEqual(['menzen-tsumo', 'san-ankou']);
  });

  test('Nine Gates cannot hold a Kan', () => {
    const kan = scoreHand(
      { concealed: parseTiles('23456789995p'), kans: ['1p'] },
      '5p',
      { selfDrawn: true, riichi: false },
      family,
    )!;
    expect(ids(kan)).not.toContain('chuuren-poutou');
  });

  test('without self-draw, a triplet completed by the winning tile is not concealed', () => {
    // On the triplet only two stay concealed, so nothing is left.
    expect(at('111m444p777s234m99p', '7s').yakuWithoutSelfDraw).toBe(false);
    // On the pair all three do.
    expect(at('111m444p777s234m99p', '9p').yakuWithoutSelfDraw).toBe(true);
    // Suuankou is lost, San Ankou and Toitoi remain.
    expect(at('444m999s333p777m22s', '4m').yakuWithoutSelfDraw).toBe(true);
  });

  test('Haitei, Rinshan and Tenhou need self-draw', () => {
    const context = { haitei: true, rinshan: true, firstDraw: true, seat: 'east' } as const;
    expect(at(PLAIN, '4m', context).yakuWithoutSelfDraw).toBe(false);
  });

  test('four triplets are Suuankou here, and Toitoi never shows', () => {
    expect(ids(at('444m999s777m555p22s', '2s'))).toEqual(['suuankou']);
  });
});

describe('Riichi level yaku', () => {
  const level = getLevel('riichi');
  const hand = (concealed: string, winning: TileKind, context: Partial<WinContext> = {}, kans: TileKind[] = []) =>
    scoreHand(
      { concealed: parseTiles(concealed), kans },
      winning,
      { selfDrawn: true, riichi: false, seat: 'south', ...context },
      level,
    )!;
  const han = (result: Score) => Object.fromEntries(result.yaku.map((y) => [y.id, y.han]));
  const tsumo = { 'menzen-tsumo': 1 };
  const PINFU = '234m567m345p789s22p';

  test('Pinfu: four sequences, a plain pair and a two-sided wait, also when self-drawn', () => {
    expect(han(hand(PINFU, '2m'))).toEqual({ ...tsumo, pinfu: 1 });
    expect(han(hand(PINFU, '4m'))).toEqual({ ...tsumo, pinfu: 1 });
  });

  test('a wind that is neither seat nor round may be the Pinfu pair', () => {
    expect(ids(hand('234m567m345p678s33z', '2m'))).toContain('pinfu');
  });

  test.each<[string, string, TileKind, Partial<WinContext>]>([
    ['a dragon pair', '234m567m345p678s55z', '2m', {}],
    ['a seat wind pair', '234m567m345p678s22z', '2m', {}],
    ['a round wind pair', '234m567m345p678s11z', '2m', {}],
    ['a closed wait', PINFU, '3m', {}],
    ['an edge wait on 3', '123m567m345p678s22p', '3m', {}],
    ['an edge wait on 7', '789m234m345p678s22p', '7m', {}],
    ['a single wait on the pair', PINFU, '2p', {}],
    ['a triplet', '234m567m345p666s22p', '2m', {}],
  ])('no Pinfu with %s', (_, concealed, winning, context) => {
    expect(ids(hand(concealed, winning, context))).not.toContain('pinfu');
  });

  test('two-sided waits at the ends: 1 on 23 and 9 on 78', () => {
    expect(ids(hand('123m567m345p678s22p', '1m'))).toContain('pinfu');
    expect(ids(hand('789m234m345p678s22p', '9m'))).toContain('pinfu');
  });

  test('a hand that is Pinfu under only one reading uses that one', () => {
    // 3m ends 123 on an edge, or 345 on an open side.
    const result = hand('123m345m456p789s22p', '3m');
    expect(ids(result)).toContain('pinfu');
    expect(result.reading).toMatchObject({ shape: 'standard', completes: 1 });
  });

  test('a wind triplet is Yakuhai only for the seat or the round', () => {
    expect(han(hand('222z123m456p789s55m', '5m'))).toEqual({ ...tsumo, 'yakuhai-seat-wind': 1 });
    expect(han(hand('111z123m456p789s55m', '5m'))).toEqual({ ...tsumo, 'yakuhai-round-wind': 1 });
    expect(han(hand('333z123m456p789s55m', '5m'))).toEqual(tsumo);
    expect(han(hand('123m456p789s55m222z', '5m', { seat: 'west' }))).toEqual(tsumo);
  });

  test('East as East is both, 2 han', () => {
    const result = hand('111z123m456p789s55m', '5m', { seat: 'east' });
    expect(han(result)).toEqual({ ...tsumo, 'yakuhai-seat-wind': 1, 'yakuhai-round-wind': 1 });
    expect(result.han).toBe(3);
    expect(result.yakuWithoutSelfDraw).toBe(true);
  });

  test('Sankantsu is three Kans', () => {
    expect(ids(hand('456m99p', '9p', {}, ['2p', '3s', '7m']))).toContain('sankantsu');
    expect(ids(hand('456m234s99p', '9p', {}, ['3s', '7m']))).not.toContain('sankantsu');
  });

  test('winds with Chanta, Honitsu, Honroutou and Shousangen', () => {
    expect(ids(hand('123m789p111s999m44z', '4z'))).toContain('chanta');
    expect(ids(hand('123m789m333z123m44z', '4z'))).toEqual(['menzen-tsumo', 'chanta', 'honitsu', 'iipeiko']);
    expect(ids(hand('111m999p333z444z99s', '9s'))).not.toContain('chanta');
    expect(ids(hand('1199m1199p11s3344z', '4z'))).toEqual(['menzen-tsumo', 'chiitoitsu', 'honroutou']);
    expect(ids(hand('666z555z77z333z456p', '4p'))).toContain('shousangen');
  });

  test.each<[string, string, TileKind, Partial<WinContext>, TileKind[], string[]]>([
    ['Kokushi Musou', '19m19p19s12345677z', '7z', {}, [], ['kokushi-musou']],
    ['Chihou', '123m456m789p555s44m', '4m', { firstDraw: true }, [], ['chiihou']],
    ['Tenhou', '123m456m789p555s44m', '4m', { firstDraw: true, seat: 'east' }, [], ['tenhou']],
    ['Shousuushii', '111z222z333z44z123m', '1m', {}, [], ['shousuushii']],
    ['Daisuushii', '111z222z333z444z99p', '9p', {}, [], ['suuankou', 'daisuushii']],
    ['Tsuuiisou as Seven Pairs', '11223344556677z', '7z', {}, [], ['tsuuiisou']],
    ['Suukantsu with Suuankou', '99p', '9p', {}, ['2p', '3s', '7m', '1z'], ['suuankou', 'suukantsu']],
  ])('%s', (_, concealed, winning, context, kans, expected) => {
    const result = hand(concealed, winning, { ...context, doraIndicators: ['8p'] }, kans);
    expect(ids(result)).toEqual(expected);
    expect(result).toMatchObject({ yakuman: expected.length, han: 0, dora: 0 });
    // Several add up. East is paid double by everyone, others only by East.
    const times = expected.length;
    expect(result.payment).toEqual(
      context.seat === 'east'
        ? { each: 16000 * times, total: 48000 * times }
        : { fromEast: 16000 * times, each: 8000 * times, total: 32000 * times },
    );
  });

  test.each<[string, string, TileKind, Partial<WinContext>, TileKind[], string]>([
    ['a terminal held twice and another missing', '19m19p1s12345677z9p', '7z', {}, [], 'kokushi-musou'],
    ['East is not Chihou', '123m456m789p555s44m', '4m', { firstDraw: true, seat: 'east' }, [], 'chiihou'],
    ['South is not Tenhou', '123m456m789p555s44m', '4m', { firstDraw: true }, [], 'tenhou'],
    ['not the first draw', '123m456m789p555s44m', '4m', {}, [], 'chiihou'],
    ['two wind triplets and a wind pair', '111z222z33z123m456m', '1m', {}, [], 'shousuushii'],
    ['three wind triplets', '111z222z333z99p123m', '1m', {}, [], 'daisuushii'],
    ['a suited pair', '111z222z333z555z99p', '9p', {}, [], 'tsuuiisou'],
    ['three Kans', '456m99p', '9p', {}, ['2p', '3s', '7m'], 'suukantsu'],
  ])('near miss: %s', (_, concealed, winning, context, kans, id) => {
    const result = scoreHand(
      { concealed: parseTiles(concealed), kans },
      winning,
      { selfDrawn: true, riichi: false, seat: 'south', ...context },
      level,
    );
    expect(result?.yaku.map((y) => y.id) ?? []).not.toContain(id);
  });

  test('a yakuman that another replaces is not told as well', () => {
    const rules: YakuTable = {
      ...YAKU_RULES,
      daisuushii: { ...YAKU_RULES.daisuushii!, check: () => true },
      shousuushii: { ...YAKU_RULES.shousuushii!, check: () => true },
    };
    const result = score('111z222z333z444z99p', '9p', { seat: 'south' }, level, rules);
    expect(ids(result)).toEqual(['suuankou', 'daisuushii']);
  });

  test('winds wrap in the dora order', () => {
    expect(hand('111z123m456p789s55m', '5m', { doraIndicators: ['4z'] }).dora).toBe(3);
  });
});

describe('an open hand without a yaku', () => {
  const hand = {
    concealed: parseTiles('23467m55p8m'),
    calls: [
      { type: 'chii', tile: '6s' },
      { type: 'chii', tile: '1p' },
    ],
  } as const;
  // Three tiles of the hand are dora.
  const indicators: TileKind[] = ['1m', '4p'];

  describe.each(['family', 'riichi'] as const)('in %s', (id) => {
    test.each([
      ['by self-draw', true, []],
      ['by self-draw, with dora', true, indicators],
      ['by Ron', false, []],
      ['by Ron, with dora', false, indicators],
    ])('is no win %s', (_, selfDrawn, doraIndicators) => {
      const context = { selfDrawn, riichi: false, seat: 'south', doraIndicators } as const;
      const score = scoreHand(hand, '8m', context, getLevel(id))!;
      expect(score).toMatchObject({ yaku: [], dora: 0, uradora: 0, han: 0 });
      expect(score.fu).toBeUndefined();
      expect(score.payment.total).toBe(0);
    });
  });

  test('a yaku makes it a win, with its dora but no uradora', () => {
    const context = {
      selfDrawn: true,
      riichi: true,
      haitei: true,
      seat: 'south',
      doraIndicators: ['1m'],
      uraIndicators: ['4p'],
    } as const;
    const score = scoreHand(hand, '8m', context, getLevel('riichi'))!;
    expect(score.yaku.map(({ id }) => id)).toEqual(['haitei']);
    expect(score).toMatchObject({ dora: 1, uradora: 0, han: 2, fu: { total: 30 } });
  });
});
