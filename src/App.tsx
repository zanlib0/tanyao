import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import {
  dealFor,
  FROM_ROAD,
  lastLevel,
  newSeed,
  openedFromRoad,
  openedStops,
  rememberLevel,
  rememberOpened,
  roundFromUrl,
  urlFor,
  type RoundSpec,
} from './game/session';
import { readEntry } from './game/address';
import { NextStop } from './components/NextStop';
import { getLevel, type LevelId } from './rules';
import { chapterAt, stopAfter, stopName, type Chapter } from './screens/chapters';
import { Road } from './screens/Road';
import { Table } from './screens/Table';
import { NamesOnHover } from './tiles/names';

function initialRound(): RoundSpec | null {
  const named = typeof window === 'undefined' ? null : roundFromUrl(readEntry());
  return named && { ...named, hand: 0 };
}

/** The second half of a double press is not a press on the screen that the first half opened. */
function useOnePressEach(screen: string | null) {
  const pressed = useRef(screen);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.detail > 1 && pressed.current !== screen) event.stopPropagation();
      else pressed.current = screen;
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [screen]);
}

export function App() {
  const [location, navigate] = useLocation();
  const path = location.replace(/(.)\/$/, '$1');
  const chapter = chapterAt(path);
  const unknown = path !== '/' && !chapter;
  const [round, setRound] = useState(initialRound);
  /** The stop the player is at: none on the road itself. */
  const stop = chapter?.id ?? round?.level ?? null;
  /** The stop they were at last, where the road opens. */
  const [left, setLeft] = useState(stop);
  if (stop && stop !== left) setLeft(stop);
  /** Going back from a page has been asked for and not yet happened. */
  const leaving = useRef(false);
  const [namesOnHover, setNamesOnHover] = useState(false);
  useOnePressEach(stop);

  useEffect(() => {
    if (round) rememberLevel(round.level);
  }, [round]);

  useEffect(() => {
    if (stop) rememberOpened(stop);
  }, [stop]);

  // An unknown address shows the road, at its own address.
  useEffect(() => {
    if (unknown) navigate('/', { replace: true });
  }, [unknown, navigate]);

  // The browser's back button leaves the table and the pages.
  useEffect(() => {
    const onPop = () => {
      leaving.current = false;
      const named = roundFromUrl(readEntry());
      setRound((previous) => {
        // Still at the same hand, as on the way back from its review.
        if (previous && named?.level === previous.level && named.seed === previous.seed) {
          return previous;
        }
        return named && { ...named, hand: (previous?.hand ?? 0) + 1 };
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const level = round ? getLevel(round.level) : null;
  const deal = useMemo(() => (round ? dealFor(getLevel(round.level), round) : null), [round]);

  const play = (id: LevelId, options?: { replace: boolean }) => {
    const next = { level: id, seed: newSeed(), hand: 0 };
    navigate(urlFor(next), options);
    setRound(next);
  };

  /** The next stop takes the page's place in the history, so Back from it is the road. */
  const goOn = (next: Chapter | LevelId) => {
    if (typeof next === 'string') play(next, { replace: true });
    else navigate(next.paths[0], { replace: true, state: window.history.state });
  };

  const backToRoad = () => {
    // A page opened by its address has nothing of the app behind it.
    if (!openedFromRoad()) {
      navigate('/', { replace: true });
      return;
    }
    // Twice in a row must not go back past the road.
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  };

  if (chapter) {
    const { Page } = chapter;
    const next = stopAfter(chapter);
    return (
      <Page
        key={chapter.id}
        path={path}
        // Another address of the page takes this one's place, so Back is still the road.
        onPath={(to) => navigate(to, { replace: true, state: window.history.state })}
        next={next && <NextStop name={stopName(next)} onNext={() => goOn(next)} />}
        onLeave={backToRoad}
      />
    );
  }
  if (!round || !level || !deal) {
    return (
      <Road
        last={typeof window === 'undefined' ? null : lastLevel()}
        opened={openedStops()}
        left={left}
        onOpen={({ paths }) => navigate(paths[0], { state: FROM_ROAD })}
        onPlay={play}
      />
    );
  }
  return (
    <NamesOnHover value={namesOnHover}>
      <Table
        key={`${round.level}:${round.seed}:${round.hand}`}
        level={level}
        deal={deal}
        spec={round}
        onNamesOnHover={setNamesOnHover}
        onAgain={() => setRound({ level: round.level, seed: newSeed(), hand: round.hand + 1 })}
        onLevels={() => {
          navigate('/');
          setRound(null);
        }}
      />
    </NamesOnHover>
  );
}
