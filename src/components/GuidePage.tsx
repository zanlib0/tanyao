import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';
import { kanFaceDown } from './Kans';
import { TopBar } from './TopBar';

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
}: {
  notation: string;
  sideways?: number;
  /** Set down as a closed Kan: the two middle tiles face down. */
  kan?: boolean;
}) {
  return (
    <span className="group">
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
}: {
  notation: string;
  /** Groups of four alike are closed Kans, already set down. */
  kans?: boolean;
}) {
  const count = parseTiles(notation.replaceAll(' ', '')).length;
  // Fourteen tiles need to be smaller than Baby's eleven, and each Kan makes one more.
  const size = count > 14 ? ' hand-row--long hand-row--kan' : count > 11 ? ' hand-row--long' : '';
  return (
    <span className={`hand-row${size}`} style={{ '--tiles': count } as CSSProperties}>
      {notation.split(' ').map((group, index) => {
        const tiles = parseTiles(group);
        const kan = kans && tiles.length === 4 && new Set(tiles).size === 1;
        return <Tiles key={index} notation={group} kan={kan} />;
      })}
    </span>
  );
}
