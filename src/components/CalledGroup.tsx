import { calledAt, parseTiles, type Opponent, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/**
 * A group made with another player's discard, as it lies on the table. With a
 * fourth tile added to it, that one lies sideways beyond the tile taken.
 */
export function CalledGroup({
  called,
  own,
  from,
  added,
}: {
  called: TileKind;
  /** The tiles that were in the hand, in notation. */
  own: string;
  from: Opponent;
  added?: TileKind;
}) {
  const tiles = parseTiles(own);
  const at = calledAt(from, tiles.length + 1);
  tiles.splice(at, 0, called);
  // Its own class keeps the bottoms level, wherever the group is put.
  return (
    <span className="group called-group">
      {tiles.map((kind, index) => {
        const tile = <Tile key={index} kind={kind} sideways={index === at} tabIndex={-1} />;
        return index === at && added ? (
          <span key={index} className="added-kan">
            <Tile kind={added} sideways tabIndex={-1} />
            {tile}
          </span>
        ) : (
          tile
        );
      })}
    </span>
  );
}
