import type { CSSProperties } from 'react';
import { kanFaceDown } from '../components/Kans';
import type { PageSpec } from '../game/session';
import { LEVELS, parseTiles, type LevelId } from '../rules';
import { Tile } from '../tiles/Tile';

/** What each level brings, laid out its own way. The winds sit round a table. */
const LAYOUTS: Record<LevelId, readonly string[]> = {
  baby: ['3m5p7s'],
  junior: ['567z'],
  family: ['5555p'],
  riichi: ['3z', '4z', '2z', '1z'],
};

function Layout({ id, step }: { id: LevelId; step: number }) {
  return (
    <span className="level__tiles" aria-hidden="true" inert>
      {LAYOUTS[id].map((group, at) => (
        <span className="group" key={group}>
          {parseTiles(group).map((kind, index) => {
            const down = id === 'family' && kanFaceDown(index);
            return (
              <span
                className="picker__tile"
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

export function LevelPicker({
  last,
  onChoose,
  onBasics,
  onDrill,
  onFu,
  back,
}: {
  last: LevelId | null;
  onChoose: (level: LevelId) => void;
  onBasics: () => void;
  onDrill: () => void;
  onFu: () => void;
  /** The page the player is on the way back from, whose button takes the focus. */
  back: PageSpec['name'] | null;
}) {
  return (
    <main className="picker">
      <header className="picker__head">
        <h1>Tanyao</h1>
        <span className="picker__pages">
          <button type="button" className="button" onClick={onBasics} autoFocus={back === 'basics'}>
            Basics
          </button>
          <button type="button" className="button" onClick={onDrill} autoFocus={back === 'drill'}>
            Tiles
          </button>
          <button type="button" className="button" onClick={onFu} autoFocus={back === 'fu'}>
            Fu
          </button>
        </span>
      </header>
      <ol className="levels" aria-label="Levels">
        {LEVELS.map((level, step) => (
          <li key={level.id} className={`levels__${level.id}`} style={{ '--step': step } as CSSProperties}>
            <button
              type="button"
              className="level"
              onClick={() => onChoose(level.id)}
              aria-label={`${level.number}. ${level.name}`}
              aria-describedby={`level-${level.id}`}
              aria-current={level.id === last || undefined}
            >
              <Layout id={level.id} step={step} />
              <span className="level__title">
                <span className="level__number">{level.number}</span>
                <span className="level__name">{level.name}</span>
              </span>
              <span className="level__summary" id={`level-${level.id}`}>
                {level.summary}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}
