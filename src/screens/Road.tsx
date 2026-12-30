import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'wouter';
import { kanFaceDown } from '../components/Kans';
import { FROM_ROAD, rememberTick, tickedStops } from '../game/session';
import { getLevel, parseTiles, type LevelId } from '../rules';
import { Tile } from '../tiles/Tile';
import { CREDITS_PATH } from './Credits';
import { LEVEL_KIND, ROAD, stopName, WELCOME, type Chapter } from './chapters';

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

/** A level's name on two lines, to take less width. */
function LevelName({ id }: { id: LevelId }) {
  return (
    <>
      <span className="level__kind">{LEVEL_KIND}</span> {getLevel(id).name}
    </>
  );
}

/** A stop's checkbox, at its place on the road: a ring, or a disc with a tick once ticked. */
function Tick({ name, ticked, onTick }: { name: string; ticked: boolean; onTick: (ticked: boolean) => void }) {
  return (
    <label className="stop__tick">
      <input
        type="checkbox"
        aria-label={`Done: ${name}`}
        checked={ticked}
        onChange={(event) => onTick(event.target.checked)}
      />
      <svg className="stop__marker" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8.5" />
        <path d="m6 10.3 2.8 2.8L14 7.5" />
      </svg>
    </label>
  );
}

/** The home screen: the way from the first tile to full riichi, with the levels along it. */
export function Road({
  last,
  left,
  onOpen,
  onPlay,
}: {
  /** The level played last. */
  last: LevelId | null;
  /** The id of the stop, or `credits`, that the player is on the way back from, which takes the focus. */
  left: string | null;
  onOpen: (chapter: Chapter) => void;
  onPlay: (level: LevelId) => void;
}) {
  const [ticked, setTicked] = useState(tickedStops);
  const tick = (id: string, on: boolean) => {
    rememberTick(id, on);
    setTicked(tickedStops());
  };
  const back = useRef<HTMLElement | null>(null);
  const focusHere = (element: HTMLElement | null) => {
    back.current = element;
  };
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

  const stop = (
    id: Chapter['id'] | LevelId,
    name: string,
    className: string,
    onClick: () => void,
    content: ReactNode,
    more?: object,
  ) => (
    <li key={id} className="road__stop">
      <Tick name={name} ticked={ticked.has(id)} onTick={(on) => tick(id, on)} />
      <button
        ref={id === left ? focusHere : undefined}
        type="button"
        className={`stop ${className}`}
        onClick={onClick}
        {...more}
      >
        <span className="stop__sign">{content}</span>
      </button>
    </li>
  );

  /** Nothing ticked and no level played: the road shows where to start. */
  const firstTime = !last && ticked.size === 0;

  const chapterStop = (chapter: Chapter) => {
    const start = chapter === WELCOME && firstTime;
    return stop(
      chapter.id,
      stopName(chapter),
      `${chapter.drill ? 'stop--drill' : 'stop--chapter'}${start ? ' stop--start' : ''}`,
      () => onOpen(chapter),
      <>
        <span>{chapter.name}</span> {chapter.topic && <span className="stop__topic">{chapter.topic}</span>}
        {start && (
          <span id="start-here" className="stop__start">
            Start here
          </span>
        )}
        {chapter.drill ? (
          <span className="stop__asks" aria-hidden="true">
            {chapter.drill}
          </span>
        ) : (
          <svg className="stop__arrow" viewBox="0 0 20 20" aria-hidden="true">
            <path d="m7 4 6 6-6 6" />
          </svg>
        )}
      </>,
      { 'aria-label': stopName(chapter), 'aria-describedby': start ? 'start-here' : undefined },
    );
  };

  return (
    <main className="home">
      <header className="home__head">
        <h1>Tanyao</h1>
        {/* Straight to where a returning player was. */}
        {last && (
          <button type="button" className="button button--primary home__last" onClick={() => onPlay(last)}>
            <LevelName id={last} />
          </button>
        )}
      </header>
      <ol className="road" aria-label="Levels">
        {chapterStop(WELCOME)}
        {ROAD.map(({ id, name, summary, level, chapters, extras }, step) => (
          <li key={id} className="part">
            <h2>
              {level ? (
                <>
                  <span className="part__number">{level.number}</span> {name}
                </>
              ) : (
                <>
                  {name} <span className="part__optional">optional</span>
                </>
              )}
            </h2>
            <p id={`part-${id}`}>{summary}</p>
            <ol className="part__stops" aria-label={name}>
              {chapters.map(chapterStop)}
              {level &&
                stop(
                  level.id,
                  stopName(level.id),
                  'level',
                  () => onPlay(level.id),
                  <>
                    <span className="level__name">
                      <LevelName id={level.id} />
                    </span>
                    <Layout id={level.id} step={step} />
                  </>,
                  { 'aria-describedby': `part-${level.id}`, 'aria-current': level.id === last || undefined },
                )}
              {extras.map(chapterStop)}
            </ol>
          </li>
        ))}
      </ol>
      <footer className="home__foot">
        <Link
          ref={left === 'credits' ? focusHere : undefined}
          className="home__credits"
          href={CREDITS_PATH}
          state={FROM_ROAD}
        >
          Credits
        </Link>
      </footer>
    </main>
  );
}
