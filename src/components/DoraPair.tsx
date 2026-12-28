import type { ReactNode } from 'react';
import type { TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/** An indicator, given as children, and the dora it points to. */
export function DoraPair({
  dora,
  children,
}: {
  dora: TileKind;
  children: ReactNode;
}) {
  return (
    <span className="dora-pair">
      {children}
      <span className="dora-pair__next" role="img" aria-label="means" />
      <Tile kind={dora} />
    </span>
  );
}
