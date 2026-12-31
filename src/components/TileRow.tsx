import type { ReactNode } from 'react';
import styles from './TileRow.module.css';

/** Words and tiles kept on one horizontal row, wrapping cleanly when narrow. */
export function TileRow({
  as: Tag = 'p',
  children,
}: {
  as?: 'p' | 'span';
  children: ReactNode;
}) {
  return <Tag className={styles.row}>{children}</Tag>;
}

/** A vertical list of tile rows without bullets or numbers. */
export function TileList({ children }: { children: ReactNode }) {
  return <ul className={styles.stack}>{children}</ul>;
}
