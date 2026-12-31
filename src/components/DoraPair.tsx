import type { ReactNode } from 'react';
import type { TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import styles from './DoraPair.module.css';
import { TileArrow } from './TileArrow';

/** An indicator, given as children, and the dora it points to. */
export function DoraPair({
  dora,
  children,
}: {
  dora: TileKind;
  children: ReactNode;
}) {
  return (
    <span className={styles.pair}>
      {children}
      <TileArrow label="means" />
      <Tile kind={dora} />
    </span>
  );
}
