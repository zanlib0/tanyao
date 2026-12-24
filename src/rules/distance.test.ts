import { describe, expect, test } from 'vitest';
import { winningTiles, type HandKinds } from './analysis';
import { distanceToReady, usefulKinds } from './distance';
import { getLevel, LEVELS, type LevelConfig } from './levels';
import { parseTiles } from './notation';
import { createRandom, shuffle } from './random';
import { COPIES_PER_KIND, isHonour, isTerminalOrHonour, rankOf, suitOf, type TileKind } from './tiles';

const hand = (notation: string, ...kans: TileKind[]): HandKinds => ({
  concealed: parseTiles(notation),
  kans,
});

/** The definition as written, searched exhaustively. Shares no code with the fast one. */
function slowDistance({ concealed, kans = [] }: HandKinds, level: LevelConfig): number {
  const held = new Map<TileKind, number>();
  for (const kind of concealed) held.set(kind, (held.get(kind) ?? 0) + 1);
  const usable = level.kinds.filter((kind) => !kans.includes(kind));
  const melds: TileKind[][] = [];
  for (const kind of usable) {
    melds.push([kind, kind, kind]);
    if (!isHonour(kind) && rankOf(kind) <= 7) {
      const next = [1, 2].map((step) => `${rankOf(kind) + step}${suitOf(kind)}` as TileKind);
      if (next.every((other) => usable.includes(other))) melds.push([kind, ...next]);
    }
  }

  const target = new Map<TileKind, number>();
  let missing = 0;
  let best = Infinity;
  /** Adds tiles to the complete hand being built, tries `then`, and takes them out. */
  const using = (tiles: readonly TileKind[], then: () => void) => {
    let added = 0;
    let taken = 0;
    for (const kind of tiles) {
      const count = (target.get(kind) ?? 0) + 1;
      if (count > COPIES_PER_KIND) break;
      target.set(kind, count);
      taken++;
      if (count > (held.get(kind) ?? 0)) added++;
    }
    missing += added;
    // Tiles are only ever added, so a branch already this far off cannot improve.
    if (taken === tiles.length && missing < best) then();
    missing -= added;
    for (let i = 0; i < taken; i++) target.set(tiles[i]!, target.get(tiles[i]!)! - 1);
  };

  const chooseMelds = (left: number, from: number) => {
    if (left === 0) {
      best = missing;
      return;
    }
    for (let i = from; i < melds.length; i++) using(melds[i]!, () => chooseMelds(left - 1, i));
  };
  for (const pair of usable) using([pair, pair], () => chooseMelds(level.melds - kans.length, 0));

  if (level.sevenPairs && kans.length === 0) {
    const choosePairs = (left: number, from: number) => {
      if (left === 0) {
        best = missing;
        return;
      }
      for (let i = from; i <= usable.length - left; i++) {
        using([usable[i]!, usable[i]!], () => choosePairs(left - 1, i + 1));
      }
    };
    choosePairs(7, 0);
  }
  if (level.thirteenOrphans && kans.length === 0) {
    const orphans = usable.filter(isTerminalOrHonour);
    for (const doubled of orphans) using([...orphans, doubled], () => {
      best = missing;
    });
  }
  return best - 1;
}

/** A hand one draw short, drawn from the level's set, half of them near to complete. */
function randomHand(level: LevelConfig, random: () => number, kanCount: number): HandKinds {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]!;
  const kans: TileKind[] = [];
  while (kans.length < kanCount) {
    const kind = pick(level.kinds);
    if (!kans.includes(kind)) kans.push(kind);
  }
  const usable = level.kinds.filter((kind) => !kans.includes(kind));
  const size = level.handSize - kans.length * 3;
  const set = shuffle(usable.flatMap((kind) => [kind, kind, kind, kind]), random);
  if (random() < 0.5) return { concealed: set.slice(0, size), kans };

  // Melds and a pair from one or two suits, then a few tiles changed at random.
  const suits = shuffle(['m', 'p', 's', 'z'], random).slice(0, 2);
  const near = usable.filter((kind) => suits.includes(suitOf(kind)));
  const from = near.length > 3 ? near : usable;
  const tiles: TileKind[] = [];
  const room = (wanted: TileKind[]) =>
    wanted.every(
      (kind) =>
        usable.includes(kind) &&
        tiles.filter((t) => t === kind).length + wanted.filter((t) => t === kind).length <= 4,
    );
  const add = (wanted: () => TileKind[]) => {
    for (;;) {
      const next = wanted();
      if (room(next)) return tiles.push(...next);
    }
  };
  for (let meld = 0; meld < level.melds - kans.length; meld++) {
    add(() => {
      const first = pick(from);
      if (random() < 0.4 || isHonour(first) || rankOf(first) > 7) return [first, first, first];
      return [0, 1, 2].map((step) => `${rankOf(first) + step}${suitOf(first)}` as TileKind);
    });
  }
  add(() => {
    const kind = pick(from);
    return [kind, kind];
  });
  const concealed = shuffle(tiles, random).slice(0, size);
  for (let changes = Math.floor(random() * 4); changes > 0; changes--) {
    const at = Math.floor(random() * concealed.length);
    const kind = pick(usable);
    if (concealed.filter((t) => t === kind).length < 4) concealed[at] = kind;
  }
  return { concealed, kans };
}

describe('known hands', () => {
  const useful = (held: HandKinds, level: LevelConfig) => usefulKinds(held, level).join(' ');

  test('a ready Baby hand with three waits', () => {
    const held = hand('345p666s78s99p');
    expect(distanceToReady(held, getLevel('baby'))).toBe(0);
    expect(useful(held, getLevel('baby'))).toBe('9p 6s 9s');
  });

  test('a hand that is better as Seven Pairs', () => {
    const held = hand('11m44m77m22p55p88s9s');
    expect(distanceToReady(held, getLevel('junior'))).toBe(0);
    expect(useful(held, getLevel('junior'))).toBe('9s');
  });

  test('a hand that is better as Thirteen Orphans', () => {
    const held = hand('19m19p19s1234567z');
    expect(distanceToReady(held, getLevel('riichi'))).toBe(0);
    expect(usefulKinds(held, getLevel('riichi'))).toHaveLength(13);
  });

  test('a hand with a Kan', () => {
    const held = hand('345p678s99s45m', '2m');
    expect(distanceToReady(held, getLevel('family'))).toBe(0);
    expect(useful(held, getLevel('family'))).toBe('3m 6m');
  });

  test('a fifth tile of a kind is never counted on', () => {
    // Ignoring the limit of four this would be ready for a second 1m.
    const held = hand('1111m234p567s');
    const level = getLevel('baby');
    expect(distanceToReady(held, level)).toBe(1);
    expect(usefulKinds(held, level)).not.toContain('1m');
  });

  test('a complete hand is one past ready', () => {
    expect(distanceToReady(hand('345p666s789s99p'), getLevel('baby'))).toBe(-1);
  });
});

describe.each(LEVELS)('random $name hands', (level) => {
  const hands = (count: number) => {
    const random = createRandom(1000 + level.number);
    const kans = level.closedKan ? [0, 0, 0, 1, 2] : [0];
    return Array.from({ length: count }, (_, i) => randomHand(level, random, kans[i % kans.length]!));
  };

  test('are ready exactly when some tile wins', () => {
    let ready = 0;
    for (const held of hands(1500)) {
      const waits = winningTiles(held, level);
      expect([held, distanceToReady(held, level) === 0]).toEqual([held, waits.length > 0]);
      if (waits.length > 0) ready++;
    }
    expect(ready).toBeGreaterThan(50);
  });

  test('match the definition searched exhaustively', () => {
    for (const held of hands(80)) {
      expect([held, distanceToReady(held, level)]).toEqual([held, slowDistance(held, level)]);
    }
  }, 60_000);
});
