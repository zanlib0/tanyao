import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import {
  basicsAddress,
  dealFor,
  FROM_PICKER,
  isNewPlayer,
  lastLevel,
  newSeed,
  nextAfterBasics,
  openedFromPicker,
  rememberBasics,
  rememberLevel,
  roundFromUrl,
  urlFor,
  type PageName,
  type RoundSpec,
} from './game/session';
import { getLevel, type LevelId } from './rules';
import { Basics } from './screens/Basics';
import { Drill } from './screens/Drill';
import { FU_SETS, FuDrill } from './screens/FuDrill';
import { LevelPicker } from './screens/LevelPicker';
import { Table } from './screens/Table';
import { NamesOnHover } from './tiles/names';

function initialRound(): RoundSpec | null {
  const named = typeof window === 'undefined' ? null : roundFromUrl(window.location);
  return named && { ...named, hand: 0 };
}

export function App() {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const path = location.replace(/(.)\/$/, '$1');
  const fuSet = FU_SETS.find((set) => set.path === path);
  const page: PageName | null =
    path === '/basics' ? 'basics' : path === '/tiles' ? 'drill' : fuSet ? 'fu' : null;
  const unknown = path !== '/' && !page;
  const [round, setRound] = useState(initialRound);
  /** The page just left, whose button on the picker takes the focus. */
  const [opened, setOpened] = useState<PageName | null>(null);
  /** Going back from a page has been asked for and not yet happened. */
  const leaving = useRef(false);
  const [namesOnHover, setNamesOnHover] = useState(false);

  useEffect(() => {
    if (!round) return;
    rememberLevel(round.level);
    window.history.replaceState(null, '', urlFor(round));
  }, [round]);

  useEffect(() => {
    if (page === 'basics') rememberBasics();
  }, [page]);

  // An unknown address shows the picker, at its own address.
  useEffect(() => {
    if (unknown) navigate('/', { replace: true });
  }, [unknown, navigate]);

  // The browser's back button leaves the table and the pages.
  useEffect(() => {
    const onPop = () => {
      leaving.current = false;
      const named = roundFromUrl(window.location);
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

  const openFromPicker = (name: PageName, address: string) => {
    navigate(address, { state: FROM_PICKER });
    setOpened(name);
  };

  const choose = (id: LevelId) => {
    setOpened(null);
    if (isNewPlayer()) {
      navigate(basicsAddress(id), { state: FROM_PICKER });
      return;
    }
    const next = { level: id, seed: newSeed(), hand: 0 };
    navigate(urlFor(next));
    setRound(next);
  };

  const playAfterBasics = (id: LevelId) => {
    // The hand takes the page's place in the history, so Back from it is the picker.
    window.scrollTo(0, 0);
    const next = { level: id, seed: newSeed(), hand: 0 };
    navigate(urlFor(next), { replace: true });
    setRound(next);
  };

  const backToPicker = () => {
    // A page opened by its address has nothing of the app behind it.
    if (!openedFromPicker()) {
      setOpened(page);
      navigate('/', { replace: true });
      return;
    }
    // Twice in a row must not go back past the picker.
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  };

  if (page === 'drill') return <Drill onLeave={backToPicker} />;
  if (fuSet) {
    return (
      <FuDrill
        set={fuSet}
        // The set takes the page's place in the history, so Back is still the picker.
        onSet={(set) => navigate(set.path, { replace: true, state: window.history.state })}
        onLeave={backToPicker}
      />
    );
  }
  if (page === 'basics') {
    const next = nextAfterBasics(search);
    return (
      <Basics
        play={next && getLevel(next).name}
        onPlay={() => next && playAfterBasics(next)}
        onLeave={backToPicker}
      />
    );
  }
  if (!round || !level || !deal) {
    return (
      <LevelPicker
        last={typeof window === 'undefined' ? null : lastLevel()}
        onChoose={choose}
        onBasics={() => openFromPicker('basics', basicsAddress(null))}
        onDrill={() => openFromPicker('drill', '/tiles')}
        onFu={() => openFromPicker('fu', FU_SETS[0].path)}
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
          navigate('/');
          setRound(null);
        }}
      />
    </NamesOnHover>
  );
}
