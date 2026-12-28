/**
 * Why a discard was weaker than the best, in a few words, or nothing at all
 * when no one reason is sure. The hand is set out in every way that is as close
 * to ready as it can be, and a reason must hold in all of them.
 */
import type { HandKinds } from './analysis';
import { shapeDistances } from './distance';
import type { LevelConfig } from './levels';
import type { Outcome } from './review';
import {
  ALL_KINDS,
  COPIES_PER_KIND,
  isHonour,
  kindIndex,
  rankOf,
  suitOf,
  type TileKind,
} from './tiles';

/** Two tiles that one more makes a group, by the guide's names. */
type Shape = 'two-sided' | 'gap' | 'edge' | 'pair';

export type Reason = 'meld' | Shape | 'dead-end' | 'lone-honour';

/** For the player. The shapes are named as in the guide. */
export const REASON_TEXT: Readonly<Record<Reason, string>> = {
  meld: 'Split a finished group',
  'two-sided': 'Broke a two-sided shape',
  gap: 'Broke a gap shape',
  edge: 'Broke an edge shape',
  pair: 'Split a pair',
  'dead-end': 'Left no useful tiles',
  'lone-honour': 'Kept a lone honour',
};

/** Tiles set out in groups, the rest loose. */
interface Layout {
  readonly groups: readonly { readonly type: 'meld' | Shape; readonly tiles: readonly TileKind[] }[];
  readonly loose: readonly TileKind[];
  readonly melds: number;
  /** Shapes on the way to being melds. */
  readonly shapes: number;
  /** 1 with a pair kept as the hand's pair. */
  readonly pair: number;
}

/** The shape two kinds make, and the kinds that finish it; null if they make none. */
function shapeOf(a: TileKind, b: TileKind): { type: Shape; finish: TileKind[] } | null {
  if (a === b) return { type: 'pair', finish: [a] };
  const suit = suitOf(a);
  if (suit !== suitOf(b) || isHonour(a)) return null;
  const low = Math.min(rankOf(a), rankOf(b));
  const high = Math.max(rankOf(a), rankOf(b));
  const at = (rank: number) => `${rank}${suit}` as TileKind;
  if (high - low === 2) return { type: 'gap', finish: [at(low + 1)] };
  if (high - low !== 1) return null;
  if (low === 1) return { type: 'edge', finish: [at(3)] };
  if (high === 9) return { type: 'edge', finish: [at(7)] };
  return { type: 'two-sided', finish: [at(low - 1), at(high + 1)] };
}

/** Every way to set out the tiles of one suit. A shape no copy is left to finish is not one. */
function layoutsOf(tiles: readonly TileKind[], usedUp: (kind: TileKind) => boolean): Layout[] {
  const counts = new Map<TileKind, number>();
  for (const kind of tiles) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  const kinds = [...counts.keys()].sort((a, b) => kindIndex(a) - kindIndex(b));

  type Choice = Omit<Layout, 'loose'> & { readonly takes: readonly TileKind[] };
  const choicesFrom = new Map<TileKind, Choice[]>();
  kinds.forEach((kind, at) => {
    const near = kinds.slice(at, at + 3);
    const choices: Choice[] = [{ takes: [kind], groups: [], melds: 0, shapes: 0, pair: 0 }];
    const meld = (takes: TileKind[]) =>
      choices.push({ takes, groups: [{ type: 'meld', tiles: takes }], melds: 1, shapes: 0, pair: 0 });
    meld([kind, kind, kind]);
    const [, second, third] = near;
    if (second && third && !isHonour(kind) && rankOf(third) === rankOf(kind) + 2) {
      meld([kind, second, third]);
    }
    const head = { type: 'pair', tiles: [kind, kind] } as const;
    choices.push({ takes: head.tiles, groups: [head], melds: 0, shapes: 0, pair: 1 });
    for (const other of near) {
      const shape = shapeOf(kind, other);
      if (!shape || shape.finish.every(usedUp)) continue;
      const takes = [kind, other];
      choices.push({ takes, groups: [{ type: shape.type, tiles: takes }], melds: 0, shapes: 1, pair: 0 });
    }
    choicesFrom.set(kind, choices);
  });

  const layouts: Layout[] = [];
  // Always from the lowest tile left, and its choices in order, so that none comes twice.
  const lay = (so: Layout, from: TileKind | undefined, first: number) => {
    const kind = kinds.find((one) => counts.get(one)! > 0);
    if (!kind) {
      layouts.push(so);
      return;
    }
    choicesFrom.get(kind)!.forEach((choice, index) => {
      if (kind === from && index < first) return;
      if (so.pair + choice.pair > 1) return;
      for (const taken of choice.takes) counts.set(taken, (counts.get(taken) ?? 0) - 1);
      if (choice.takes.every((taken) => counts.get(taken)! >= 0)) {
        const next = {
          groups: [...so.groups, ...choice.groups],
          loose: choice.groups.length > 0 ? so.loose : [...so.loose, kind],
          melds: so.melds + choice.melds,
          shapes: so.shapes + choice.shapes,
          pair: so.pair + choice.pair,
        };
        lay(next, kind, index);
      }
      for (const taken of choice.takes) counts.set(taken, counts.get(taken)! + 1);
    });
  };
  lay({ groups: [], loose: [], melds: 0, shapes: 0, pair: 0 }, undefined, 0);
  return layouts;
}

/** A layout's worth towards ready. */
const worth = ({ melds, shapes, pair }: Pick<Layout, 'melds' | 'shapes' | 'pair'>) =>
  melds * 2 + shapes + pair;

/**
 * For any tile held, the ways to set out its suit that are part of a whole hand
 * as close to ready as it can be. Null when the hand cannot be read this way.
 */
function closestLayouts(
  hand: HandKinds,
  level: LevelConfig,
): { distance: number; of: (kind: TileKind) => Layout[]; all: (kind: TileKind) => Layout[] } | null {
  const { standard, sevenPairs, thirteenOrphans } = shapeDistances(hand, level);
  const distance = Math.min(standard, sevenPairs, thirteenOrphans);
  // Thirteen Orphans has no groups to speak of.
  if (thirteenOrphans === distance) return null;

  const { concealed, kans = [] } = hand;
  const usedUp = (kind: TileKind) =>
    kans.includes(kind) || concealed.filter((held) => held === kind).length === COPIES_PER_KIND;
  const room = level.melds - kans.length;
  const suits = new Map(
    (['m', 'p', 's', 'z'] as const).map((suit) => {
      const tiles = concealed.filter((kind) => suitOf(kind) === suit);
      return [suit, layoutsOf(tiles, usedUp)];
    }),
  );
  const all = (kind: TileKind) => suits.get(suitOf(kind))!;

  const standardOf = (kind: TileKind): Layout[] => {
    // What the other suits can add, whatever their tiles.
    let others = [{ melds: 0, shapes: 0, pair: 0 }];
    for (const [suit, layouts] of suits) {
      if (suit === suitOf(kind)) continue;
      const sums = new Map<string, (typeof others)[number]>();
      const distinct = new Map(layouts.map((so) => [`${so.melds} ${so.shapes} ${so.pair}`, so]));
      for (const a of others) {
        for (const b of distinct.values()) {
          const sum = { melds: a.melds + b.melds, shapes: a.shapes + b.shapes, pair: a.pair + b.pair };
          if (sum.melds + sum.shapes > room || sum.pair > 1) continue;
          sums.set(`${sum.melds} ${sum.shapes} ${sum.pair}`, sum);
        }
      }
      others = [...sums.values()];
    }
    return all(kind).filter((so) =>
      others.some(
        (rest) =>
          so.melds + so.shapes + rest.melds + rest.shapes <= room &&
          so.pair + rest.pair <= 1 &&
          room * 2 - worth(so) - worth(rest) === distance,
      ),
    );
  };

  const sevenPairsOf = (kind: TileKind): Layout => {
    const tiles = concealed.filter((held) => suitOf(held) === suitOf(kind));
    const kinds = ALL_KINDS.filter((one) => tiles.includes(one));
    const held = (one: TileKind) => tiles.filter((tile) => tile === one).length;
    const paired = kinds.filter((one) => held(one) >= 2);
    return {
      groups: paired.map((one) => ({ type: 'pair', tiles: [one, one] })),
      loose: kinds.flatMap((one) => Array<TileKind>(held(one) >= 2 ? held(one) - 2 : 1).fill(one)),
      melds: 0,
      shapes: 0,
      pair: 0,
    };
  };

  // Where copies have run out, groups alone do not say how far a hand is.
  if (standard === distance && standardOf(concealed[0]!).length === 0) return null;
  return {
    distance,
    all,
    of: (kind) => [
      ...(standard === distance ? standardOf(kind) : []),
      ...(sevenPairs === distance ? [sevenPairsOf(kind)] : []),
    ],
  };
}

/** The shapes a loose tile makes with the other loose ones. */
function looseShapes({ loose }: Layout, kind: TileKind): Shape[] {
  const others = [...loose];
  others.splice(others.indexOf(kind), 1);
  return others.flatMap((other) => shapeOf(kind, other)?.type ?? []);
}

/** What a kind is part of, wherever a copy of it lies: null for a loose tile that makes no shape. */
function partsOf(so: Layout, kind: TileKind): ('meld' | Shape | null)[] {
  const grouped = so.groups.filter(({ tiles }) => tiles.includes(kind)).map(({ type }) => type);
  if (!so.loose.includes(kind)) return grouped;
  const shapes = looseShapes(so, kind);
  return [...grouped, ...(shapes.length > 0 ? shapes : [null])];
}

/** How many more unseen tiles the best discard keeps useful, among those that `counts` picks. */
function lost(best: Outcome, made: Outcome, counts: (kind: TileKind) => boolean): number {
  return best.useful
    .filter(({ kind }) => counts(kind) && !made.useful.some((useful) => useful.kind === kind))
    .reduce((sum, { unseen }) => sum + unseen, 0);
}

/**
 * The reason a discard that was not the best was weaker. `held` is the hand
 * before it, the drawn tile included; `discards` what each discard would leave,
 * and `best` the best of them.
 */
export function weakerReason(
  held: HandKinds,
  made: Outcome,
  discards: readonly Outcome[],
  best: readonly Outcome[],
  level: LevelConfig,
): Reason | null {
  if (made.count === 0) return 'dead-end';

  const layouts = closestLayouts(held, level);
  // Where the best is itself a step back, what is used up decides, not the groups.
  if (!layouts || best[0]!.distance !== layouts.distance) return null;

  const { tile } = made;
  const closest = layouts.of(tile);
  const parts = new Set(closest.flatMap((so) => partsOf(so, tile)));
  const [part] = parts;
  const only = parts.size === 1 && part ? part : null;

  /** What would finish the shapes that a tile makes with any other held, of the kinds that `of` picks. */
  const finishers = (kind: TileKind, of: (type: Shape) => boolean) => {
    const others = [...held.concealed];
    others.splice(others.indexOf(kind), 1);
    return others.flatMap((other) => {
      const shape = shapeOf(kind, other);
      return shape && of(shape.type) ? shape.finish : [];
    });
  };
  /** Shapes whose loss a reason about this one must not be mixed up with: a two-sided one beats the rest. */
  const rivals = (type: Shape) => only !== 'two-sided' || type === only;
  /** Every unseen tile that is useful after some discard that stays as close. */
  const open = new Set(
    discards
      .filter(({ distance }) => distance === layouts.distance)
      .flatMap(({ useful }) => useful.flatMap(({ kind, unseen }) => (unseen > 0 ? kind : []))),
  );
  /**
   * Whether the reason can be told of this discard alone. No tile marked best
   * may be in a rival shape in any closest reading, nor give up an unseen tile
   * that would finish one, however the hand is read.
   */
  const apart = () =>
    best.every(
      ({ tile: other, useful }) =>
        layouts
          .of(other)
          .flatMap((so) => partsOf(so, other))
          .every((type) => type === null || type === 'meld' || !rivals(type)) &&
        finishers(other, rivals).every(
          (kind) => !open.has(kind) || useful.some((left) => left.kind === kind),
        ),
    );
  const finish = finishers(tile, (type) => type === only);

  if (made.distance > layouts.distance) {
    // Needed in every reading, and always for the same thing.
    if (!only || closest.some((so) => so.loose.includes(tile))) return null;
    if (only !== 'meld') {
      // A shape that nothing unseen can finish was not worth keeping. A pair may be the hand's own.
      const live = best.every(({ useful }) =>
        useful.some(({ kind, unseen }) => unseen > 0 && finish.includes(kind)),
      );
      return apart() && (live || only === 'pair') ? only : null;
    }
    // The tiles left must make fewer melds however they are put together, and the best discard's not.
    const keepsMelds = (kind: TileKind) => {
      const all = layouts.all(kind);
      const most = Math.max(...all.map(({ melds }) => melds));
      return all.some((so) => so.melds === most && so.loose.includes(kind));
    };
    return !keepsMelds(tile) && best.every((one) => keepsMelds(one.tile)) ? 'meld' : null;
  }

  /** Whether what this explains is at least all that the discard fell short by. */
  const explains = (counts: (kind: TileKind) => boolean) =>
    best.every((one) => made.count + lost(one, made, counts) >= one.count);

  if (only && only !== 'meld' && apart() && explains((kind) => finish.includes(kind))) return only;

  // With a second one, the best discard would have kept a lone honour too.
  const lone = held.concealed.filter(
    (kind, _, all) => isHonour(kind) && all.filter((one) => one === kind).length === 1,
  );
  // An honour makes no sequences; the discard would have.
  if (lone.length === 1 && best.every((one) => one.tile === lone[0]) && !isHonour(tile)) {
    const joins = (kind: TileKind) => kind !== tile && shapeOf(tile, kind) !== null;
    if (explains(joins)) return 'lone-honour';
  }
  return null;
}
