import { useEffect, useRef, useState } from 'react';
import { newSeed } from '../game/session';
import { askAgain, createRandom, DRILL_SETS, shuffle, type DrillSet } from '../rules';
import { Tile } from '../tiles/Tile';

/** The set with its mnemonics, before a round and again after one. */
function Overview({
  set,
  done,
  onSet,
  onStart,
  onLeave,
}: {
  set: DrillSet;
  /** A round of this set has just been finished. */
  done: boolean;
  onSet: (set: DrillSet) => void;
  onStart: () => void;
  onLeave: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current!.focus({ preventScroll: true });
  }, []);

  return (
    <main className="drill">
      <header className="drill__head">
        <h1 ref={title} tabIndex={-1}>
          {done ? `All ${set.tiles.length} named` : 'Tiles'}
        </h1>
        <button type="button" className="button button--primary" onClick={onStart}>
          {done ? 'Again' : 'Start'}
        </button>
        <button type="button" className="button button--quiet" onClick={onLeave}>
          Levels
        </button>
      </header>
      <div className="drill__sets" role="group" aria-label="Set">
        {DRILL_SETS.map((other) => (
          <button
            key={other.name}
            type="button"
            className="button"
            aria-pressed={other === set}
            onClick={() => onSet(other)}
          >
            {other.name}
          </button>
        ))}
      </div>
      <ul className="drill__tiles" aria-label={set.name}>
        {set.tiles.map(({ kind, meaning, mnemonic }) => (
          <li key={kind}>
            <Tile kind={kind} picture />
            <span>
              <span className="drill__meaning">{meaning}</span>
              <span className="drill__mnemonic">{mnemonic}</span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** One tile at a time, until each has been named. Nothing here tells the answer before it is given. */
function Round({
  set,
  onDone,
  onLeave,
}: {
  set: DrillSet;
  onDone: () => void;
  onLeave: () => void;
}) {
  const [random] = useState(() => createRandom(newSeed()));
  /** The first is the one being asked. */
  const [left, setLeft] = useState(() => shuffle(set.tiles, random));
  /** The wrong answer given, until the player continues. */
  const [wrong, setWrong] = useState<string | null>(null);
  const asked = left[0]!;
  const missed = wrong !== null;

  const answer = (meaning: string) => {
    if (missed) return;
    if (meaning !== asked.meaning) setWrong(meaning);
    else if (left.length === 1) onDone();
    else setLeft(left.slice(1));
  };
  const goOn = () => {
    setLeft(askAgain(left, random));
    setWrong(null);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const prompt = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (missed) next.current!.focus();
    else prompt.current!.focus({ preventScroll: true });
  }, [missed]);

  // The number keys answer, wherever the focus is.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        // A key held down must not answer the next question or skip the correction.
        if (event.key === 'Enter') event.preventDefault();
        return;
      }
      if (event.ctrlKey || event.altKey || event.metaKey || !/^[1-9]$/.test(event.key)) return;
      const chosen = set.tiles[Number(event.key) - 1];
      if (chosen) answer(chosen.meaning);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <main className="drill drill--round">
      <header className="drill__head">
        <h1>Tiles</h1>
        <span role="status">{left.length} left</span>
        <button type="button" className="button button--quiet" onClick={onLeave}>
          Levels
        </button>
      </header>
      <div className="drill__asked">
        <Tile
          key={asked.kind}
          kind={asked.kind}
          label={missed ? asked.meaning : 'Tile to name'}
          tabIndex={-1}
        />
      </div>
      <div className="drill__say">
        {missed ? (
          <>
            <p id="drill-answer">
              <span className="drill__meaning">
                {asked.meaning}, not {wrong}
              </span>
              <span className="drill__mnemonic">{asked.mnemonic}</span>
            </p>
            <button
              ref={next}
              type="button"
              className="button button--primary"
              aria-describedby="drill-answer"
              onClick={goOn}
            >
              Continue
            </button>
          </>
        ) : (
          <h2 ref={prompt} tabIndex={-1}>
            Which tile is this?
          </h2>
        )}
      </div>
      <div className="drill__answers" role="group" aria-label="Answers" data-count={set.tiles.length}>
        {set.tiles.map(({ meaning }, index) => (
          <button
            key={meaning}
            type="button"
            className="button"
            disabled={missed}
            data-right={(missed && meaning === asked.meaning) || undefined}
            aria-keyshortcuts={String(index + 1)}
            onClick={(event) => {
              // The second half of a double press is not an answer to the next tile.
              if (event.detail < 2) answer(meaning);
            }}
          >
            {meaning}
          </button>
        ))}
      </div>
    </main>
  );
}

/** Learning to name the tiles that cannot be counted. */
export function Drill({ onLeave }: { onLeave: () => void }) {
  const [set, setSet] = useState(DRILL_SETS[0]!);
  const [stage, setStage] = useState<'before' | 'round' | 'done'>('before');

  if (stage === 'round') {
    return <Round set={set} onDone={() => setStage('done')} onLeave={onLeave} />;
  }
  return (
    <Overview
      set={set}
      done={stage === 'done'}
      onSet={(chosen) => {
        if (chosen === set) return;
        setSet(chosen);
        setStage('before');
      }}
      onStart={() => setStage('round')}
      onLeave={onLeave}
    />
  );
}
