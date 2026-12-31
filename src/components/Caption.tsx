import type { ReactNode } from 'react';
import styles from './Caption.module.css';

/** Secondary muted text on its own line. */
export function Caption({ children }: { children: ReactNode }) {
  return <span className={styles.caption}>{children}</span>;
}
