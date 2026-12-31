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
  const usable = level.kinds.filter((kind) => !kans.includes(kind));
  const indexOf = new Map(usable.map((kind, i) => [kind, i]));
  const held = new Uint8Array(usable.length);
  for (const kind of concealed) {
    const at = indexOf.get(kind);
    if (at !== undefined) held[at]!++;
  }

  interface Meld {
    readonly a: number;
    readonly b: number;
    readonly c: number;
    /** Minimum missing tiles this meld must add (exact when target is empty). */
    readonly minCost: number;
  }
  const melds: Meld[] = [];
  for (let i = 0; i < usable.length; i++) {
    const kind = usable[i]!;
    melds.push({ a: i, b: i, c: i, minCost: 3 - Math.min(3, held[i]!) });
    if (!isHonour(kind) && rankOf(kind) <= 7) {
      const b = indexOf.get(`${rankOf(kind) + 1}${suitOf(kind)}` as TileKind);
      const c = indexOf.get(`${rankOf(kind) + 2}${suitOf(kind)}` as TileKind);
      if (b !== undefined && c !== undefined) {
        const matched = (held[i]! > 0 ? 1 : 0) + (held[b]! > 0 ? 1 : 0) + (held[c]! > 0 ? 1 : 0);
        melds.push({ a: i, b, c, minCost: 3 - matched });
      }
    }
  }
  // Try the cheapest melds and pairs first so branch-and-bound prunes early.
  melds.sort((x, y) => x.minCost - y.minCost);
  const pairOrder = usable.map((_, i) => i).sort((x, y) => Math.min(2, held[y]!) - Math.min(2, held[x]!));

  const target = new Uint8Array(usable.length);
  let missing = 0;
  let best = Infinity;

  if (level.thirteenOrphans && kans.length === 0) {
    const orphans = usable.flatMap((kind, i) => (isTerminalOrHonour(kind) ? [i] : []));
    for (const doubled of orphans) {
      let need = 0;
      for (const i of orphans) {
        const want = i === doubled ? 2 : 1;
        if (want > held[i]!) need += want - held[i]!;
      }
      if (need < best) best = need;
    }
  }

  if (level.sevenPairs && kans.length === 0) {
    const choosePairs = (left: number, from: number) => {
      if (left === 0) {
        best = missing;
        return;
      }
      for (let i = from; i <= pairOrder.length - left; i++) {
        const p = pairOrder[i]!;
        const cost = 2 - Math.min(2, held[p]!);
        // pairOrder is sorted by cost ascending, so no later choice can average less.
        if (missing + left * cost >= best) break;
        missing += cost;
        choosePairs(left - 1, i + 1);
        missing -= cost;
      }
    };
    choosePairs(7, 0);
  }

  const chooseMelds = (left: number, from: number) => {
    if (left === 0) {
      best = missing;
      return;
    }
    for (let i = from; i < melds.length; i++) {
      const meld = melds[i]!;
      // melds is sorted by minCost ascending, so any `left` melds from here cost at least `left * minCost`.
      if (missing + left * meld.minCost >= best) break;
      const { a, b, c } = meld;
      let added = 0;
      const ca = target[a]! + 1;
      if (ca > COPIES_PER_KIND) continue;
      target[a] = ca;
      if (ca > held[a]!) added++;
      const cb = target[b]! + 1;
      if (cb > COPIES_PER_KIND) {
        target[a] = ca - 1;
        continue;
      }
      target[b] = cb;
      if (cb > held[b]!) added++;
      const cc = target[c]! + 1;
      if (cc > COPIES_PER_KIND) {
        target[b] = cb - 1;
        target[a] = ca - 1;
        continue;
      }
      target[c] = cc;
      if (cc > held[c]!) added++;
      missing += added;
      if (missing < best) chooseMelds(left - 1, i);
      missing -= added;
      target[c] = cc - 1;
      target[b] = cb - 1;
      target[a] = ca - 1;
    }
  };

  const neededMelds = level.melds - kans.length;
  for (const pair of pairOrder) {
    const pairCost = 2 - Math.min(2, held[pair]!);
    if (pairCost >= best) break;
    target[pair] = 2;
    missing = pairCost;
    chooseMelds(neededMelds, 0);
    target[pair] = 0;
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
  if (random() < 0.5) {
    const set = shuffle(usable.flatMap((kind) => [kind, kind, kind, kind]), random);
    return { concealed: set.slice(0, size), kans };
  }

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
    for (const held of hands(750)) {
      const waits = winningTiles(held, level);
      const isReady = distanceToReady(held, level) === 0;
      if (isReady !== (waits.length > 0)) {
        expect([held, isReady]).toEqual([held, waits.length > 0]);
      }
      if (waits.length > 0) ready++;
    }
    expect(ready).toBeGreaterThan(50);
  });

  test('match the definition searched exhaustively', () => {
    for (const held of hands(80)) {
      const fast = distanceToReady(held, level);
      const exact = slowDistance(held, level);
      if (fast !== exact) expect([held, fast]).toEqual([held, exact]);
    }
    expect(true).toBe(true);
  });
});
