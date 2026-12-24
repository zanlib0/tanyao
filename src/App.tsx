import { useEffect, useMemo, useState } from 'react';
import {
  dealFor,
  lastLevel,
  newSeed,
  rememberLevel,
  roundFromUrl,
  urlFor,
  type RoundSpec,
} from './game/session';
import { getLevel, type LevelId } from './rules';
import { LevelPicker } from './screens/LevelPicker';
import { Table } from './screens/Table';
import { NamesOnHover } from './tiles/names';

function initialRound(): RoundSpec | null {
  const named = typeof window === 'undefined' ? null : roundFromUrl(window.location.search);
  return named && { ...named, hand: 0 };
}

export function App() {
  const [round, setRound] = useState(initialRound);
  const [namesOnHover, setNamesOnHover] = useState(false);

  useEffect(() => {
    if (round) rememberLevel(round.level);
    window.history.replaceState(null, '', urlFor(round));
  }, [round]);

  // The browser's back button leaves the table.
  useEffect(() => {
    const onPop = () => {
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

  const choose = (id: LevelId) => {
    const next = { level: id, seed: newSeed(), hand: 0 };
    window.history.pushState(null, '', urlFor(next));
    setRound(next);
  };

  if (!round || !level || !deal) {
    return <LevelPicker last={typeof window === 'undefined' ? null : lastLevel()} onChoose={choose} />;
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
