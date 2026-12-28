/** What a hand at a real table needs beyond what the app plays: the Baby sheet's rules. */
import { usefulKinds } from './distance';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import type { TileKind } from './tiles';

export const STARTING_POINTS = 25000;

/** The point sticks of a set, smallest first. */
export const POINT_STICKS = [100, 1000, 5000, 10000] as const;

export type PointStick = (typeof POINT_STICKS)[number];

/** The stick put down with Riichi. */
export const RIICHI_STICK: PointStick = 1000;

/** How many discards make a row. */
export const DISCARD_ROW = 6;

/** A player's discards, and which of them was the Riichi discard. */
export const DISCARDS_EXAMPLE = { tiles: '1m9p1s9m2p8s1p7m3s', riichi: 7 };

/** A ready hand, group by group, and what completes it. */
export const READY_EXAMPLE = '345p 222s 78s 99p';

export const readyExampleWaits = (): TileKind[] =>
  usefulKinds({ concealed: parseTiles(READY_EXAMPLE.replaceAll(' ', '')) }, getLevel('baby'));
