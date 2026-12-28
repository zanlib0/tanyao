import type { Tile as TileModel } from '../rules';
import { Tile, type TileProps } from '../tiles/Tile';

/**
 * A physical tile of the round. There is one `Piece` per tile on screen, and its
 * id is how the tile is followed from one place to the next.
 */
export function Piece({
  tile,
  faceDown,
  still,
  ...props
}: {
  tile: TileModel;
  /** Was already here, so does not turn over as it appears. */
  still?: boolean;
} & Omit<TileProps, 'kind'>) {
  return (
    <span className="piece" data-piece={tile.id} data-still={still || undefined}>
      <Tile kind={faceDown ? undefined : tile.kind} faceDown={faceDown} {...props} />
    </span>
  );
}
