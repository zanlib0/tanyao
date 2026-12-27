import { useEffect, useMemo, useRef, useState } from 'react';
import {
  dealFor,
  isNewPlayer,
  lastLevel,
  newSeed,
  pageFromHistory,
  rememberBasics,
  rememberLevel,
  roundFromUrl,
  urlFor,
  type PageSpec,
  type RoundSpec,
} from './game/session';
import { getLevel, type LevelId } from './rules';
import { Basics } from './screens/Basics';
import { Drill } from './screens/Drill';
import { FuDrill } from './screens/FuDrill';
import { LevelPicker } from './screens/LevelPicker';
import { Table } from './screens/Table';
import { NamesOnHover } from './tiles/names';

function initialRound(): RoundSpec | null {
  const named = typeof window === 'undefined' ? null : roundFromUrl(window.location.search);
  return named && { ...named, hand: 0 };
}

export function App() {
  const [round, setRound] = useState(initialRound);
  const [page, setPage] = useState(() =>
    typeof window === 'undefined' ? null : pageFromHistory(),
  );
  /** The page last opened from the picker, where its button takes the focus back after it. */
  const [opened, setOpened] = useState<PageSpec['name'] | null>(null);
  /** Going back from a page has been asked for and not yet happened. */
  const leaving = useRef(false);
  const [namesOnHover, setNamesOnHover] = useState(false);

  useEffect(() => {
    if (round) rememberLevel(round.level);
    if (page?.name === 'basics') rememberBasics();
    window.history.replaceState(page && { page }, '', urlFor(round));
  }, [round, page]);

  // The browser's back button leaves the table and the pages.
  useEffect(() => {
    const onPop = () => {
      leaving.current = false;
      setPage(pageFromHistory());
      const named = roundFromUrl(window.location.search);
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

  const open = (next: PageSpec) => {
    window.history.pushState({ page: next }, '', urlFor(null));
    setPage(next);
  };

  const openFromPicker = (next: PageSpec) => {
    open(next);
    setOpened(next.name);
  };

  const choose = (id: LevelId) => {
    setOpened(null);
    if (isNewPlayer()) {
      open({ name: 'basics', next: id });
      return;
    }
    const next = { level: id, seed: newSeed(), hand: 0 };
    window.history.pushState(null, '', urlFor(next));
    setRound(next);
  };

  const playAfterBasics = (next: LevelId) => {
    // The hand takes the page's place in the history, so Back from it is the picker.
    window.scrollTo(0, 0);
    setPage(null);
    setRound({ level: next, seed: newSeed(), hand: 0 });
  };

  const backToPicker = () => {
    // Twice in a row must not go back past the picker.
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  };

  if (page?.name === 'drill') return <Drill onLeave={backToPicker} />;
  if (page?.name === 'fu') return <FuDrill onLeave={backToPicker} />;
  if (page) {
    const { next } = page;
    return (
      <Basics
        leave={next ? `Play ${getLevel(next).name}` : 'Levels'}
        onLeave={() => (next ? playAfterBasics(next) : backToPicker())}
      />
    );
  }
  if (!round || !level || !deal) {
    return (
      <LevelPicker
        last={typeof window === 'undefined' ? null : lastLevel()}
        onChoose={choose}
        onBasics={() => openFromPicker({ name: 'basics', next: null })}
        onDrill={() => openFromPicker({ name: 'drill' })}
        onFu={() => openFromPicker({ name: 'fu' })}
        back={opened}
      />
    );
  }
  return (
    <NamesOnHover value={namesOnHover}>
      <Table
        key={`${round.level}:${round.seed}:${round.hand}`}
        level={level}
        deal={deal}
        onNamesOnHover={setNamesOnHover}
        onAgain={() => setRound({ level: round.level, seed: newSeed(), hand: round.hand + 1 })}
        onLevels={() => {
          window.history.pushState(null, '', urlFor(null));
          setRound(null);
        }}
      />
    </NamesOnHover>
  );
}
