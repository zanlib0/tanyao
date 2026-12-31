import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { parseTiles, type Opponent, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import { CalledGroup } from './CalledGroup';
import styles from './GuidePage.module.css';
import { kanFaceDown } from './Kans';
import { TopBar } from './TopBar';

export type TileSize = 'xs' | 'sm' | 'md' | 'lg';

export interface OpenCall {
  called: TileKind;
  own: string;
  from?: Opponent;
  added?: TileKind;
}

/** A chapter to read: one column of words and pictures, with the way on at its end. */
export function GuidePage({
  title,
  next,
  onLeave,
  className = 'basics',
  children,
}: {
  title: string;
  next: ReactNode;
  onLeave: () => void;
  /** For a page with a layout of its own, without the basics' styles for lists and tiles. */
  className?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <TopBar pinned title={title} titleRef={heading} onBack={onLeave} />
      <main className={className}>
        {children}
        {next}
      </main>
    </>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Pictures, not controls: read out by name, but no stops for the Tab key. */
export function Tiles({
  notation,
  sideways,
  kan = false,
  size,
  inline = false,
}: {
  notation: string;
  sideways?: number;
  /** Set down as a closed Kan: the two middle tiles face down. */
  kan?: boolean;
  /** Named tile width; defaults to the surrounding `--tile-width`. */
  size?: TileSize;
  /** Sit level inside a running sentence. */
  inline?: boolean;
}) {
  const className = ['group', size && styles[size], inline && styles.inline].filter(Boolean).join(' ');
  return (
    <span className={className}>
      {parseTiles(notation).map((kind, index) => {
        const down = kan && kanFaceDown(index);
        return (
          <Tile
            key={index}
            kind={down ? undefined : kind}
            faceDown={down}
            sideways={index === sideways}
            tabIndex={-1}
          />
        );
      })}
    </span>
  );
}

/** A whole hand in one row, with a gap at each space. */
export function HandRow({
  notation,
  kans = false,
  calls,
}: {
  notation: string;
  /** Groups of four alike are closed Kans, already set down. */
  kans?: boolean;
  /** Called groups laid out at the right of the hand. */
  calls?: readonly OpenCall[];
}) {
  const count = parseTiles(notation.replaceAll(' ', '')).length;
  // Fourteen tiles need to be smaller than Baby's eleven, and each Kan makes one more.
  const size = count > 14 ? ' hand-row--long hand-row--kan' : count > 11 ? ' hand-row--long' : '';
  const open = calls && calls.length > 0 ? ` ${styles.open}` : '';
  return (
    <span className={`hand-row${size}${open}`} style={{ '--tiles': count } as CSSProperties}>
      {notation.split(' ').map((group, index) => {
        const tiles = parseTiles(group);
        const kan = kans && tiles.length === 4 && new Set(tiles).size === 1;
        return <Tiles key={index} notation={group} kan={kan} />;
      })}
      {calls && calls.length > 0 && (
        <span className={styles.calls}>
          {calls.map(({ called, own, from = 'across', added }, index) => (
            <CalledGroup key={`${called}${own}${index}`} called={called} own={own} from={from} added={added} />
          ))}
        </span>
      )}
    </span>
  );
}
