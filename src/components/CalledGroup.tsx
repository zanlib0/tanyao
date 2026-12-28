import { CALLED_AT, formatTiles, parseTiles, type Opponent, type TileKind } from '../rules';
import { Tiles } from './GuidePage';

/** A group made with another player's discard, as it lies on the table. */
export function CalledGroup({
  called,
  own,
  from,
}: {
  called: TileKind;
  /** The tiles that were in the hand, in notation. */
  own: string;
  from: Opponent;
}) {
  const tiles = parseTiles(own);
  tiles.splice(CALLED_AT[from], 0, called);
  return <Tiles notation={formatTiles(tiles)} sideways={CALLED_AT[from]} />;
}
