import { describe, expect, test } from 'vitest';
import { explainIncomplete, isComplete, readHand, winningTiles, winReadings, type Reading } from './analysis';
import { getLevel, type LevelConfig, type LevelId } from './levels';
import { formatTiles, parseTiles } from './notation';
import { createRandom } from './random';
import { isHonour, rankOf, sortKinds, suitOf, type TileKind } from './tiles';

const baby = getLevel('baby');
const junior = getLevel('junior');
const family = getLevel('family');
const riichi = getLevel('riichi');

const hand = (concealed: string, kans = '') => ({
  concealed: parseTiles(concealed),
  // Each kan is named by one tile.
  kans: parseTiles(kans),
});

/** `123m 111p / 99s`, `pairs 22m ...` or `orphans 1m`, so readings compare as text. */
const describeReading = (reading: Reading) => {
  if (reading.shape === 'seven-pairs') {
    return `pairs ${reading.pairs.map((kind) => formatTiles([kind, kind])).join(' ')}`;
  }
  if (reading.shape === 'thirteen-orphans') return `orphans ${reading.pair}`;
  const melds = reading.melds.map((meld) => formatTiles(meld.tiles)).sort();
  return `${melds.join(' ')} / ${formatTiles([reading.pair, reading.pair])}`;
};
const readings = (concealed: string, level: LevelConfig, kans = '') =>
  readHand(hand(concealed, kans), level).map(describeReading).sort();

describe('readHand', () => {
  test('three melds and a pair in Baby', () => {
    expect(readings('345p666s789s99p', baby)).toEqual(['345p 666s 789s / 99p']);
  });

  test('111222333m reads as triplets or as sequences', () => {
    expect(readings('111222333m99p', baby)).toEqual([
      '111m 222m 333m / 99p',
      '123m 123m 123m / 99p',
    ]);
  });

  test('44556677m has a reading for each pair that works', () => {
    expect(readings('44556677m', baby, '')).toEqual([]); // eight tiles is not a hand
    expect(readings('44556677m999p', baby)).toEqual(['456m 456m 999p / 77m', '567m 567m 999p / 44m']);
  });

  test('a hand that is both Ryanpeiko and seven pairs', () => {
    expect(readings('223344m556677p88s', junior)).toEqual([
      '234m 234m 567p 567p / 88s',
      'pairs 22m 33m 44m 55p 66p 77p 88s',
    ]);
  });

  test('seven pairs need seven different pairs and a level that has them', () => {
    expect(readings('11m33m55m77m99m22p44p', junior)).toEqual(['pairs 11m 33m 55m 77m 99m 22p 44p']);
    expect(readings('1111m33m55m77m99m22p', junior)).toEqual([]);
    expect(readHand(hand('11m33m55m77m99m22p44p'), { ...junior, sevenPairs: false })).toEqual([]);
  });

  test('thirteen orphans, only where the level has it', () => {
    expect(readings('19m19p19s12345677z', riichi)).toEqual(['orphans 7z']);
    expect(readings('19m19p19s12345677z', family)).toEqual([]);
    expect(readings('19m19p19s12345678m', riichi)).toEqual([]);
  });

  test('closed kans count as melds', () => {
    expect(readHand(hand('123m456p99s', '7s 5z'), family)).toEqual([
      {
        shape: 'standard',
        melds: [
          { type: 'kan', tiles: ['7s', '7s', '7s', '7s'] },
          { type: 'kan', tiles: ['5z', '5z', '5z', '5z'] },
          { type: 'sequence', tiles: ['1m', '2m', '3m'] },
          { type: 'sequence', tiles: ['4p', '5p', '6p'] },
        ],
        pair: '9s',
      },
    ]);
    expect(readings('99s', family, '1m2m3m4m')).toEqual(['1111m 2222m 3333m 4444m / 99s']);
    expect(readings('123m456p789s123s99s', family, '5z')).toEqual([]); // too many tiles
  });

  test('a kan rules out seven pairs and thirteen orphans', () => {
    expect(readings('11m33m55m77m99m2p', junior, '5z')).toEqual([]);
  });

  test('honours never form sequences', () => {
    expect(readings('123z456m789p111s22p', riichi)).toEqual([]);
  });
});

describe('winReadings', () => {
  const wins = (concealed: string, winning: TileKind, level: LevelConfig, kans = '') =>
    winReadings(hand(concealed, kans), winning, level)
      .map((win) => {
        if (win.shape !== 'standard') return describeReading(win);
        const completed =
          win.completes === 'pair' ? 'pair' : formatTiles(win.melds[win.completes]!.tiles);
        return `${describeReading(win)} on ${completed}`;
      })
      .sort();

  test('lists each group the winning tile could complete, once', () => {
    expect(wins('23344455m999p', '4m', baby)).toEqual([]); // 12 tiles
    expect(wins('234456m444s55m', '4m', baby)).toEqual([
      '234m 444s 456m / 55m on 234m',
      '234m 444s 456m / 55m on 456m',
    ]);
    expect(wins('111222333m99p', '1m', baby)).toEqual([
      '111m 222m 333m / 99p on 111m',
      '123m 123m 123m / 99p on 123m',
    ]);
    expect(wins('123m456p789s55s', '1s', baby)).toEqual([]);
    expect(wins('123m345p666s55m', '5m', family, '9s')).toEqual([
      '123m 345p 666s 9999s / 55m on pair',
    ]);
  });

  test('the winning tile never completes a kan', () => {
    expect(wins('123m456p789s789s99s', '9s', family)).toHaveLength(2);
    expect(wins('123m456p99s', '7s', family, '7s 5z')).toEqual([]);
  });

  test('covers the other shapes', () => {
    expect(wins('223344m556677p88s', '8s', junior)).toEqual([
      '234m 234m 567p 567p / 88s on pair',
      'pairs 22m 33m 44m 55p 66p 77p 88s',
    ]);
  });
});

describe('winningTiles', () => {
  const waits = (concealed: string, level: LevelConfig, kans = '') =>
    winningTiles(hand(concealed, kans), level);

  test('345p666s78s99p waits on 6s and 9s, and on 9p', () => {
    // Issue #4 names 6s and 9s. 9p also works: 345p 999p 678s with 66s as the pair.
    expect(waits('345p666s78s99p', baby)).toEqual(['9p', '6s', '9s']);
  });

  test('1112345678999p waits on all nine dots', () => {
    expect(waits('1112345678999p', junior)).toEqual(parseTiles('123456789p'));
  });

  test('excludes a tile already held four times, in hand or in a kan', () => {
    // Only a fifth 1m would pair the lone one.
    expect(waits('1111m234p567s', baby)).toEqual([]);
    expect(waits('234p567s789s1m', family, '1m')).toEqual([]);
  });

  test('includes seven pairs and thirteen orphans waits', () => {
    expect(waits('11m33m55m77m99m22p4p', junior)).toEqual(['4p']);
    expect(waits('19m19p19s1234567z', riichi)).toEqual(parseTiles('19m19p19s1234567z'));
  });

  test('is empty for the wrong number of tiles', () => {
    expect(waits('345p666s78s9p', baby)).toEqual([]);
  });
});

describe('explainIncomplete', () => {
  const explain = (concealed: string, level: LevelConfig, kans = '') =>
    explainIncomplete(hand(concealed, kans), level);

  test('melds without a pair', () => {
    expect(explain('345p666s789s19p', baby)).toEqual({
      melds: 3,
      hasPair: false,
      message: 'You have three melds. You still need a pair.',
    });
  });

  test('melds and a pair', () => {
    expect(explain('345p666s147m99p', baby)).toEqual({
      melds: 2,
      hasPair: true,
      message: 'You have two melds and a pair. You still need one more meld.',
    });
  });

  test('neither', () => {
    expect(explain('147m258p369s29m', baby)).toEqual({
      melds: 0,
      hasPair: false,
      message: 'You have no melds and no pair. You still need three melds and a pair.',
    });
    expect(explain('123m147m258p369s9s2p', junior)).toMatchObject({ melds: 1, hasPair: true });
    expect(explain('123m47m258p369s', baby).message).toBe(
      'You have one meld and no pair. You still need two more melds and a pair.',
    );
  });

  test('counts the most melds, using a pair only from what is left', () => {
    // 111m can give a meld or a pair, not both.
    expect(explain('111m456p789s37s', baby)).toMatchObject({ melds: 3, hasPair: false });
    expect(explain('22334455m19p9s', baby)).toMatchObject({ melds: 2, hasPair: true });
  });

  test('counts closed kans', () => {
    expect(explain('123m456p19s', family, '7s 5z')).toMatchObject({ melds: 4, hasPair: false });
  });
});

describe('random complete hands are recognised', () => {
  test.each([baby, junior, family, riichi])('$name', (level) => {
    const random = createRandom(2024);
    const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]!;
    const sequenceStarts = level.kinds.filter((kind) => !isHonour(kind) && rankOf(kind) <= 7);

    for (let i = 0; i < 500; i++) {
      const used = new Map<TileKind, number>();
      const take = (tiles: TileKind[]) => {
        const next = new Map(used);
        for (const kind of tiles) next.set(kind, (next.get(kind) ?? 0) + 1);
        if (tiles.some((kind) => next.get(kind)! > 4)) return false;
        for (const [kind, count] of next) used.set(kind, count);
        return true;
      };
      const concealed: TileKind[] = [];
      const kans: TileKind[] = [];
      let melds = 0;
      while (melds < level.melds) {
        const roll = random();
        if (level.closedKan && roll < 0.15) {
          const kind = pick(level.kinds);
          if (!take([kind, kind, kind, kind])) continue;
          kans.push(kind);
        } else {
          let tiles: TileKind[];
          if (roll < 0.5) {
            const kind = pick(level.kinds);
            tiles = [kind, kind, kind];
          } else {
            const first = pick(sequenceStarts);
            tiles = [0, 1, 2].map((n) => `${rankOf(first) + n}${suitOf(first)}` as TileKind);
          }
          if (!take(tiles)) continue;
          concealed.push(...tiles);
        }
        melds++;
      }
      let pair = pick(level.kinds);
      while (!take([pair, pair])) pair = pick(level.kinds);
      concealed.push(pair, pair);

      const built = { concealed: sortKinds(concealed), kans };
      const label = `${formatTiles(built.concealed)} + kans ${kans.join(' ')}`;
      expect(isComplete(built, level), label).toBe(true);
    }
  });
});

describe('a near miss of another shape', () => {
  const message = (notation: string, level: LevelId) =>
    explainIncomplete({ concealed: parseTiles(notation) }, getLevel(level)).message;

  test('six pairs are told as pairs', () => {
    expect(message('1133m5577p2299s56z', 'junior')).toBe(
      'You have no melds and a pair. You still need four melds. For Seven Pairs you have 6 different pairs and need seven.',
    );
  });

  test('four of a kind count as one pair', () => {
    expect(message('1111m5577p2299s66z', 'junior')).toContain(
      'For Seven Pairs you have 6 different pairs and need seven. Four of a kind count as one pair.',
    );
  });

  test('the orphans still needed are named', () => {
    expect(message('19m19p19s12345z555m', 'riichi')).toContain(
      'For Thirteen Orphans you still need (Green) hatsu, (Red) chun.',
    );
    expect(message('19m19p19s1234567z5m', 'riichi')).toContain(
      'you still need a second of one of them.',
    );
  });

  test('not in a level without the shape, nor for an ordinary hand', () => {
    expect(message('19m19p19s12345z555m', 'family')).not.toContain('Orphans');
    expect(message('123m456p789s1177z2p', 'junior')).not.toContain('Seven Pairs');
  });
});
