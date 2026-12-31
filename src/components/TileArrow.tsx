import styles from './TileArrow.module.css';

/** A small arrow showing what tiles lead to. */
export function TileArrow({ label }: { label: string }) {
  return <span className={styles.arrow} role="img" aria-label={label} />;
}
