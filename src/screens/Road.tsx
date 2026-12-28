import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { kanFaceDown } from '../components/Kans';
import { getLevel, parseTiles, type LevelId } from '../rules';
import { Tile } from '../tiles/Tile';
import { ROAD, stopName, type Chapter } from './chapters';

/** What each level brings, laid out its own way. The winds sit round a table. */
const LAYOUTS: Record<LevelId, readonly string[]> = {
  baby: ['3m5p7s'],
  junior: ['567z'],
  family: ['5555p'],
  riichi: ['3z', '4z', '2z', '1z'],
};

function Layout({ id, step }: { id: LevelId; step: number }) {
  return (
    <span className={`level__tiles level__tiles--${id}`} aria-hidden="true" inert>
      {LAYOUTS[id].map((group, at) => (
        <span className="group" key={group}>
          {parseTiles(group).map((kind, index) => {
            const down = id === 'family' && kanFaceDown(index);
            return (
              <span
                className="level__tile"
                key={index}
                style={{ '--order': step * 2 + at * 3 + index } as CSSProperties}
              >
                <Tile
                  kind={down ? undefined : kind}
                  faceDown={down}
                  sideways={id === 'riichi' && (at === 1 || at === 2)}
                  tabIndex={-1}
                />
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/** A stop's place on the road: a ring, or a disc with a tick once it has been opened. */
function Marker({ opened }: { opened: boolean }) {
  return (
    <svg className="stop__marker" viewBox="0 0 20 20" aria-hidden="true" data-opened={opened || undefined}>
      <circle cx="10" cy="10" r="8.5" />
      {opened && <path d="m6 10.3 2.8 2.8L14 7.5" />}
    </svg>
  );
}

/** The home screen: the way from the first tile to full riichi, with the levels along it. */
export function Road({
  last,
  opened,
  left,
  onOpen,
  onPlay,
}: {
  /** The level played last. */
  last: LevelId | null;
  /** The ids of the stops opened so far. */
  opened: ReadonlySet<string>;
  /** The id of the stop the player is on the way back from, which takes the focus. */
  left: string | null;
  onOpen: (chapter: Chapter) => void;
  onPlay: (level: LevelId) => void;
}) {
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const element = back.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const show = () => element.scrollIntoView({ block: 'center' });
    show();
    // Again, after the browser has put back where the road was scrolled to on Back.
    const frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, []);

  const stop = (id: string, className: string, onClick: () => void, content: ReactNode, more?: object) => (
    <li key={id}>
      <button
        ref={id === left ? back : undefined}
        type="button"
        className={`stop ${className}`}
        onClick={onClick}
        {...more}
      >
        <Marker opened={opened.has(id)} />
        <span className="stop__sign">{content}</span>
      </button>
      {opened.has(id) && <span className="visually-hidden">Opened</span>}
    </li>
  );

  return (
    <main className="home">
      <header className="home__head">
        <h1>Tanyao</h1>
        {/* Straight to where a returning player was. */}
        {last && (
          <button type="button" className="button button--primary" onClick={() => onPlay(last)}>
            Play {getLevel(last).name}
          </button>
        )}
      </header>
      <ol className="road" aria-label="Levels">
        {ROAD.map(({ level, chapters }, step) => (
          <li key={level.id} className="part">
            <h2>
              <span className="part__number">{level.number}</span> {level.name}
            </h2>
            <p id={`level-${level.id}`}>{level.summary}</p>
            <ol className="part__stops" aria-label={level.name}>
              {chapters.map((chapter) =>
                stop(
                  chapter.id,
                  'stop--chapter',
                  () => onOpen(chapter),
                  <>
                    <span>{chapter.name}</span> {chapter.topic && <span className="stop__topic">{chapter.topic}</span>}
                    <svg className="stop__arrow" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="m7 4 6 6-6 6" />
                    </svg>
                  </>,
                  { 'aria-label': stopName(chapter) },
                ),
              )}
              {stop(
                level.id,
                'level',
                () => onPlay(level.id),
                <>
                  <span className="level__name">{stopName(level.id)}</span>
                  <Layout id={level.id} step={step} />
                </>,
                { 'aria-describedby': `level-${level.id}`, 'aria-current': level.id === last || undefined },
              )}
            </ol>
          </li>
        ))}
      </ol>
    </main>
  );
}
