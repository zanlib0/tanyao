import type { ReactNode } from 'react';
import type { Tile as TileModel } from '../rules';
import { Piece } from './Piece';

/** As a closed Kan is set down at a table: the two middle tiles face down. */
export const kanFaceDown = (index: number) => index === 1 || index === 2;

/** The closed Kans, set apart from the hand. */
export function Kans({
  kans,
  showNames,
  tabIndex,
}: {
  kans: readonly (readonly TileModel[])[];
  showNames: boolean;
  /** For a place among all the Kan tiles, when the caller rows them with others. */
  tabIndex?: (index: number) => number;
}): ReactNode {
  return kans.map((kan, at) => (
    <div className="group kan" role="group" aria-label="Closed Kan" key={kan[0]!.id}>
      {kan.map((tile, index) => (
        <Piece
          key={tile.id}
          tile={tile}
          faceDown={kanFaceDown(index)}
          showName={showNames}
          tabIndex={tabIndex?.(at * 4 + index) ?? 0}
        />
      ))}
    </div>
  ));
}
