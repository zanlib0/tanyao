/** The wall from the dice to the end of the deal, step by step. The app builds none: the guide shows it. */
import type { Random } from './random';
import {
  breakWall,
  DEAL_ROUNDS,
  DEAL_TAKE,
  dealOrder,
  INDICATOR_STACK,
  SEATS,
  sideCounts,
  STACK_TILES,
  stacksFrom,
  type WallStack,
} from './tablePlay';
import type { Wind } from './tiles';

export type Dice = readonly [number, number];

export const rollDice = (random: Random): Dice => {
  const die = () => Math.floor(random() * 6) + 1;
  return [die(), die()];
};

export const totalOf = ([one, other]: Dice): number => one + other;

export const WALL_STEPS = ['roll', 'side', 'break', 'dead', 'fours', 'singles', 'extra'] as const;
export type WallStep = (typeof WALL_STEPS)[number];

/** Tiles taken from the wall at once. */
export interface Take {
  readonly seat: Wind;
  readonly step: WallStep;
  /** Whole stacks, or one tile of a stack. */
  readonly tiles: 'stacks' | 'top' | 'under';
  readonly stacks: readonly WallStack[];
}

/** Every take of the deal, in order. */
export function dealTakes(roll: number): Take[] {
  const order = dealOrder();
  const wall = stacksFrom(breakWall(roll).dealFrom, Math.ceil(order.length / STACK_TILES));
  const inFours = DEAL_ROUNDS * SEATS.length * DEAL_TAKE;
  const takes: Take[] = [];
  for (let at = 0; at < order.length; ) {
    const seat = order[at]!;
    const first = Math.floor(at / STACK_TILES);
    if (at < inFours) {
      takes.push({ seat, step: 'fours', tiles: 'stacks', stacks: wall.slice(first, first + DEAL_TAKE / STACK_TILES) });
      at += DEAL_TAKE;
    } else {
      const step = at < inFours + SEATS.length ? 'singles' : 'extra';
      takes.push({ seat, step, tiles: at % STACK_TILES === 0 ? 'top' : 'under', stacks: [wall[first]!] });
      at += 1;
    }
  }
  return takes;
}

/** The table at one step: what has been done up to and including it. */
export interface WallView {
  /** The numbers counted at each side. */
  readonly counts: Readonly<Record<Wind, readonly number[]>>;
  /** The side the dice pick, once counted. */
  readonly side?: Wind;
  /** The last stack before the break, once broken. */
  readonly breakAfter?: WallStack;
  /** From the break on. */
  readonly dead: readonly WallStack[];
  /** The stack of the dead wall with the dora indicator on top, face down until the deal is done. */
  readonly indicator?: { readonly stack: WallStack; readonly faceUp: boolean };
  readonly takes: readonly Take[];
  /** How many tiles each player has. */
  readonly held: Readonly<Record<Wind, number>>;
}

export function wallAt(roll: number, step: WallStep): WallView {
  const reached = (other: WallStep) => WALL_STEPS.indexOf(step) >= WALL_STEPS.indexOf(other);
  const { side, dead } = breakWall(roll);
  const takes = dealTakes(roll).filter((take) => reached(take.step));
  const bySeat = <T>(value: (seat: Wind) => T) =>
    Object.fromEntries(SEATS.map((seat) => [seat, value(seat)])) as Record<Wind, T>;
  return {
    counts: bySeat((seat) => (reached('side') ? sideCounts(seat, roll) : [])),
    ...(reached('side') && { side }),
    ...(reached('break') && { breakAfter: dead[0]! }),
    dead: reached('dead') ? dead : [],
    ...(reached('dead') && { indicator: { stack: dead[INDICATOR_STACK - 1]!, faceUp: reached('extra') } }),
    takes,
    held: bySeat((seat) =>
      takes
        .filter((take) => take.seat === seat)
        .reduce((sum, { tiles }) => sum + (tiles === 'stacks' ? DEAL_TAKE : 1), 0),
    ),
  };
}
