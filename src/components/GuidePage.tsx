import { useEffect, useRef, type ReactNode } from 'react';
import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';
import { TopBar } from './TopBar';

/** A chapter to read: one column of words and pictures, with the way on at its end. */
export function GuidePage({
  title,
  next,
  onLeave,
  children,
}: {
  title: string;
  next: ReactNode;
  onLeave: () => void;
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
      <main className="basics">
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
export function Tiles({ notation, sideways }: { notation: string; sideways?: number }) {
  return (
    <span className="group">
      {parseTiles(notation).map((kind, index) => (
        <Tile key={index} kind={kind} sideways={index === sideways} tabIndex={-1} />
      ))}
    </span>
  );
}

/** A whole hand in one row, with a gap at each space. */
export function HandRow({ notation }: { notation: string }) {
  // Fourteen tiles need to be smaller than Baby's eleven.
  const long = parseTiles(notation.replaceAll(' ', '')).length > 11;
  return (
    <span className={long ? 'hand-row hand-row--long' : 'hand-row'}>
      {notation.split(' ').map((group, index) => (
        <Tiles key={index} notation={group} />
      ))}
    </span>
  );
}
