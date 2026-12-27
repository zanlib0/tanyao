import { useState } from 'react';
import { DRILL_SETS, shuffle, type DrillSet } from '../rules';
import { Tile } from '../tiles/Tile';
import { DrillIntro, DrillRound } from './DrillParts';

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
  return (
    <DrillIntro
      title={done ? `All ${set.tiles.length} named` : 'Tiles'}
      start={done ? 'Again' : 'Start'}
      onStart={onStart}
      onLeave={onLeave}
    >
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
            <Tile kind={kind} picture traced />
            <span>
              <span className="drill__meaning">{meaning}</span>
              <span className="drill__mnemonic">{mnemonic}</span>
            </span>
          </li>
        ))}
      </ul>
    </DrillIntro>
  );
}

/** Learning to name the tiles that cannot be counted. */
export function Drill({ onLeave }: { onLeave: () => void }) {
  const [set, setSet] = useState(DRILL_SETS[0]!);
  const [stage, setStage] = useState<'before' | 'round' | 'done'>('before');

  if (stage === 'round') {
    return (
      <DrillRound
        title="Tiles"
        prompt="Which tile is this?"
        deal={(random) => shuffle(set.tiles, random)}
        answers={set.tiles.map(({ meaning }, index) => ({ name: meaning, keys: String(index + 1) }))}
        answerTo={({ meaning }) => meaning}
        show={({ kind, meaning }, missed) => (
          <Tile
            key={kind}
            kind={kind}
            label={missed ? meaning : 'Tile to name'}
            traced={missed}
            tabIndex={-1}
          />
        )}
        correct={({ meaning, mnemonic }, wrong) => (
          <>
            <span className="drill__meaning">
              {meaning}, not {wrong}
            </span>
            <span className="drill__mnemonic">{mnemonic}</span>
          </>
        )}
        onDone={() => setStage('done')}
        onLeave={onLeave}
      />
    );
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
