/** What a player's own discards do to the wins of a ready hand. */
import type { TileKind } from './tiles';

/** The first of a player's own discards that is a wait of their hand: it rules out Ron on every wait. */
export const discardedWait = (
  waits: readonly TileKind[],
  discards: readonly TileKind[],
): TileKind | undefined => discards.find((kind) => waits.includes(kind));
