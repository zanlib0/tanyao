/** What a player's own discards do to the wins of a ready hand. */
import { winningTiles } from './analysis';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { FURITEN_EXAMPLE } from './tablePlay';
import type { Tile, TileKind } from './tiles';

/** The first of a player's own discards that is a wait of their hand: it rules out Ron on every wait. */
export const discardedWait = (
  waits: readonly TileKind[],
  discards: readonly TileKind[],
): TileKind | undefined => discards.find((kind) => waits.includes(kind));

/** How a ready hand can be won on one of its waits. */
export interface WaitWins {
  readonly wait: TileKind;
  readonly tsumo: true;
  readonly ron: boolean;
  /** Why not by Ron: the wait itself if it was discarded, otherwise another that was. */
  readonly discarded?: TileKind;
}

/** Each wait of the ready hand shown, after the discards given. The hand has a yaku on any of them. */
export function furitenExampleWins(discards: readonly TileKind[]): WaitWins[] {
  const concealed = parseTiles(FURITEN_EXAMPLE.hand.replaceAll(' ', ''));
  const waits = winningTiles({ concealed }, getLevel('family'));
  const first = discardedWait(waits, discards);
  return waits.map((wait) =>
    first === undefined
      ? { wait, tsumo: true, ron: true }
      : { wait, tsumo: true, ron: false, discarded: discards.includes(wait) ? wait : first },
  );
}

/** The tiles that can be discarded beside that hand: those already in its discards, then the rest. */
export const furitenExampleTiles = (): { discards: Tile[]; others: Tile[] } => {
  const discards = parseTiles(FURITEN_EXAMPLE.discards).map((kind, id) => ({ id, kind }));
  const others = parseTiles(FURITEN_EXAMPLE.others).map((kind, at) => ({ id: discards.length + at, kind }));
  return { discards, others };
};
