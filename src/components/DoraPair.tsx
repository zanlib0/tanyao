import type { ReactNode } from 'react';
import type { TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/** An indicator, given as children, and the dora it points to. */
export function DoraPair({
  dora,
  still = false,
  children,
}: {
  dora: TileKind;
  /** No stop for the Tab key, as on a page to read. */
  still?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="dora-pair">
      {children}
      <span className="dora-pair__next" role="img" aria-label="means" />
      <Tile kind={dora} tabIndex={still ? -1 : 0} />
    </span>
  );
}
