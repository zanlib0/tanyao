import { useEffect, useMemo, useRef, useState } from 'react';
import {
  basicsFromHistory,
  dealFor,
  isNewPlayer,
  lastLevel,
  newSeed,
  rememberBasics,
  rememberLevel,
  roundFromUrl,
  urlFor,
  type BasicsSpec,
  type RoundSpec,
} from './game/session';
import { getLevel, type LevelId } from './rules';
import { Basics } from './screens/Basics';
import { LevelPicker } from './screens/LevelPicker';
import { Table } from './screens/Table';
import { NamesOnHover } from './tiles/names';

function initialRound(): RoundSpec | null {
  const named = typeof window === 'undefined' ? null : roundFromUrl(window.location.search);
  return named && { ...named, hand: 0 };
}

export function App() {
  const [round, setRound] = useState(initialRound);
  const [basics, setBasics] = useState(() =>
    typeof window === 'undefined' ? null : basicsFromHistory(),
  );
  /** The basics were opened from the picker, which takes the focus back after them. */
  const [reopened, setReopened] = useState(false);
  /** Going back from the basics has been asked for and not yet happened. */
  const leaving = useRef(false);
  const [namesOnHover, setNamesOnHover] = useState(false);

  useEffect(() => {
    if (round) rememberLevel(round.level);
    if (basics) rememberBasics();
    window.history.replaceState(basics && { basics }, '', urlFor(round));
  }, [round, basics]);

  // The browser's back button leaves the table and the basics.
  useEffect(() => {
    const onPop = () => {
      leaving.current = false;
      setBasics(basicsFromHistory());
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

  const openBasics = (next: BasicsSpec['next']) => {
    window.history.pushState({ basics: { next } }, '', urlFor(null));
    setBasics({ next });
    setReopened(next === null);
  };

  const choose = (id: LevelId) => {
    if (isNewPlayer()) {
      openBasics(id);
      return;
    }
    setReopened(false);
    const next = { level: id, seed: newSeed(), hand: 0 };
    window.history.pushState(null, '', urlFor(next));
    setRound(next);
  };

  const leaveBasics = (next: BasicsSpec['next']) => {
    if (next) {
      // The hand takes the page's place in the history, so Back from it is the picker.
      window.scrollTo(0, 0);
      setBasics(null);
      setRound({ level: next, seed: newSeed(), hand: 0 });
    } else if (!leaving.current) {
      // Twice in a row must not go back past the picker.
      leaving.current = true;
      window.history.back();
    }
  };

  if (basics) {
    return (
      <Basics
        leave={basics.next ? `Play ${getLevel(basics.next).name}` : 'Levels'}
        onLeave={() => leaveBasics(basics.next)}
      />
    );
  }
  if (!round || !level || !deal) {
    return (
      <LevelPicker
        last={typeof window === 'undefined' ? null : lastLevel()}
        onChoose={choose}
        onBasics={() => openBasics(null)}
        focusBasics={reopened}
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
