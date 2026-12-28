import type { ReactNode } from 'react';
import { useDrillStage } from '../game/useDrillStage';
import { shuffle, type DrillSet } from '../rules';
import { Tile } from '../tiles/Tile';
import { DrillIntro, DrillRound } from './DrillParts';

/** Learning to name one set of the tiles that cannot be counted. */
export function Drill({ set, next, onLeave }: { set: DrillSet; next: ReactNode; onLeave: () => void }) {
  const { stage, start, finish, leave } = useDrillStage();

  if (stage === 'round') {
    return (
      <DrillRound
        title={set.name}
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
        onDone={finish}
        onLeave={leave}
      />
    );
  }
  const done = stage === 'done';
  // The set with its mnemonics, before a round and again after one.
  return (
    <DrillIntro
      title={done ? `All ${set.tiles.length} named` : set.name}
      done={done}
      next={next}
      onStart={start}
      onLeave={onLeave}
    >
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
