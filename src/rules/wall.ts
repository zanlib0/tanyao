/** Building the wall and dealing from it, either from a seed or as fixed for a test. */
import type { LevelConfig, LevelId } from './levels';
import { parseTiles } from './notation';
import { createRandom, shuffle } from './random';
import { COPIES_PER_KIND, kindIndex, type Tile, type TileKind, type Wind } from './tiles';

const KAN_REPLACEMENTS = 4;
/** One indicator, plus one for each possible Kan. */
const KAN_DORA_INDICATORS = 5;

/** Everything set out at the start of a round. */
export interface Deal {
  readonly levelId: LevelId;
  readonly seat: Wind;
  /** The starting hand, unsorted. */
  readonly hand: readonly Tile[];
  /**
   * Every remaining live tile, first drawn first: the player's draw, then one for
   * each opponent to discard, and so on. The level's draw limit ends the round.
   */
  readonly live: readonly Tile[];
  /** Kan replacement tiles, first used first. */
  readonly replacements: readonly Tile[];
  /** Index 0 is shown from the start; later ones are turned by Kans. */
  readonly doraIndicators: readonly Tile[];
  /** Paired by index with `doraIndicators`. */
  readonly uraIndicators: readonly Tile[];
}

/** How many tiles the level sets aside. */
export function deadWallSizes(level: LevelConfig): { replacements: number; indicators: number } {
  return {
    replacements: level.closedKan ? KAN_REPLACEMENTS : 0,
    indicators: !level.dora ? 0 : level.kanDora ? KAN_DORA_INDICATORS : 1,
  };
}

/** Every tile in the level's set, in hand order. */
export function buildTiles(level: LevelConfig): Tile[] {
  return level.kinds.flatMap((kind) =>
    Array.from({ length: COPIES_PER_KIND }, (_, copy) => ({
      id: kindIndex(kind) * COPIES_PER_KIND + copy,
      kind,
    })),
  );
}

/** The deal for a level and seed. Also picks the seat where the level has more than one. */
export function dealRound(level: LevelConfig, seed: number): Deal {
  const random = createRandom(seed);
  const seat = level.seats[Math.floor(random() * level.seats.length)]!;
  const tiles = shuffle(buildTiles(level), random);

  const sizes = deadWallSizes(level);
  let at = 0;
  const take = (count: number) => tiles.slice(at, (at += count));

  return {
    levelId: level.id,
    seat,
    hand: take(level.handSize),
    replacements: take(sizes.replacements),
    doraIndicators: take(sizes.indicators),
    uraIndicators: take(sizes.indicators),
    live: tiles.slice(at),
  };
}

/** Tiles as compact notation (`345p99s`) or a list of kinds. */
export type TileSpec = string | readonly TileKind[];

export interface FixedDeal {
  /** The whole starting hand. */
  readonly hand: TileSpec;
  /** The player's first draws, in order. */
  readonly draws?: TileSpec;
  /** The opponents' first discards, in the order they land: three after each of the player's. */
  readonly opponents?: TileSpec;
  readonly replacements?: TileSpec;
  readonly doraIndicators?: TileSpec;
  readonly uraIndicators?: TileSpec;
  /** Defaults to the level's first seat. */
  readonly seat?: Wind;
}

/**
 * A deal with chosen tiles, for tests. Whatever is not named is filled from the
 * rest of the set in a fixed shuffled order. Throws if the level cannot produce it.
 */
export function fixedDeal(level: LevelConfig, fixed: FixedDeal): Deal {
  const sizes = deadWallSizes(level);
  const seat = fixed.seat ?? level.seats[0]!;
  if (!level.seats.includes(seat)) throw new Error(`${level.name} has no ${seat} seat`);

  const pool = shuffle(buildTiles(level), createRandom(0));
  const pick = (spec: TileSpec | undefined, part: string, max: number): Tile[] => {
    const kinds = typeof spec === 'string' ? parseTiles(spec) : (spec ?? []);
    if (kinds.length > max) throw new Error(`${level.name} allows ${max} ${part}`);
    return kinds.map((kind) => {
      const index = pool.findIndex((tile) => tile.kind === kind);
      if (index < 0) throw new Error(`${level.name} has no ${kind} left for ${part}`);
      return pool.splice(index, 1)[0]!;
    });
  };

  const hand = pick(fixed.hand, 'hand tiles', level.handSize);
  if (hand.length !== level.handSize) {
    throw new Error(`${level.name} needs a ${level.handSize}-tile hand, got ${hand.length}`);
  }
  // Take every named tile before filling, so a filler never uses up a named one.
  const draws = pick(fixed.draws, 'draws', pool.length);
  const opponents = pick(fixed.opponents, 'opponents’ discards', level.opponents && pool.length);
  const replacements = pick(fixed.replacements, 'replacement tiles', sizes.replacements);
  const dora = pick(fixed.doraIndicators, 'dora indicators', sizes.indicators);
  const ura = pick(fixed.uraIndicators, 'uradora indicators', sizes.indicators);

  const fill = (part: Tile[], count: number) => [...part, ...pool.splice(0, count - part.length)];

  const dead = {
    replacements: fill(replacements, sizes.replacements),
    doraIndicators: fill(dora, sizes.indicators),
    uraIndicators: fill(ura, sizes.indicators),
  };
  const live: Tile[] = [];
  while (draws.length + opponents.length + pool.length > 0) {
    const from = live.length % (1 + level.opponents) === 0 ? draws : opponents;
    // Once the set runs out, whatever was named is still dealt.
    live.push((from.shift() ?? pool.shift() ?? draws.shift() ?? opponents.shift())!);
  }
  return { levelId: level.id, seat, hand, ...dead, live };
}
