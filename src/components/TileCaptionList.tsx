import type { TileKind } from '../rules';
import { Tiles } from './GuidePage';
import styles from './TileCaptionList.module.css';

/** Tiles shown side by side, each with a short caption beneath it. */
export function TileCaptionList({
  items,
}: {
  items: readonly { kind: TileKind; caption: string }[];
}) {
  return (
    <ul className={styles.list}>
      {items.map(({ kind, caption }) => (
        <li key={kind} className={styles.item}>
          <Tiles notation={kind} />
          <span>{caption}</span>
        </li>
      ))}
    </ul>
  );
}
