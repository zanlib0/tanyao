import { formatTiles, type FuPiece } from '../rules';
import { Tile } from '../tiles/Tile';
import { CalledGroup } from './CalledGroup';
import { kanFaceDown } from './Kans';

/** The tiles of a piece, as they lie at the table, with the winning tile apart. */
export function FuPieceTiles({ piece: { type, tiles, winning, open, from = 'left' } }: { piece: FuPiece }) {
  if (open) {
    const [called, ...own] = tiles;
    return (
      <span className="fu-piece">
        <CalledGroup called={called!} own={formatTiles(own)} from={from} />
      </span>
    );
  }
  return (
    <span className="fu-piece">
      <span className="group">
        {tiles.map((kind, index) => {
          const down = type === 'kan' && kanFaceDown(index);
          return <Tile key={index} kind={down ? undefined : kind} faceDown={down} tabIndex={-1} />;
        })}
      </span>
      {winning && <Tile kind={winning} winning tabIndex={-1} />}
    </span>
  );
}
