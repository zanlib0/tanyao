import type { CSSProperties } from 'react';
import { LEVELS, parseTiles, type LevelId } from '../rules';
import { Tile } from '../tiles/Tile';

/** The tiles that stand for what each level brings. Decoration only. */
const EMBLEMS: Record<LevelId, string> = {
  baby: '3m5p7s',
  junior: '567z',
  family: '5555p',
  riichi: '1234z',
  'riichi-fu': '19m',
};

export function LevelPicker({
  last,
  onChoose,
}: {
  last: LevelId | null;
  onChoose: (level: LevelId) => void;
}) {
  return (
    <main className="picker">
      <header className="picker__head">
        <h1>Tanyao</h1>
        <p>Practise riichi mahjong for a real table. Draw, discard, and complete your hand.</p>
        <div className="picker__hand" aria-hidden="true" inert>
          {['345p', '666s', '789s', '99p'].map((group, at) => (
            <span className="group" key={group}>
              {parseTiles(group).map((kind, index) => (
                <span
                  className="picker__tile"
                  key={index}
                  style={{ '--order': at * 3 + index } as CSSProperties}
                >
                  <Tile kind={kind} tabIndex={-1} />
                </span>
              ))}
            </span>
          ))}
        </div>
      </header>

      <ol className="levels" aria-label="Levels">
        {LEVELS.map((level) => (
          <li key={level.id}>
            <button
              type="button"
              className="level"
              aria-disabled={!level.available || undefined}
              onClick={() => level.available && onChoose(level.id)}
              aria-describedby={`level-${level.id}`}
              aria-label={`${level.number}. ${level.name}`}
            >
              <span className="level__number" aria-hidden="true">
                {level.number}
              </span>
              <span className="level__text" id={`level-${level.id}`}>
                <span className="level__title">
                  <span className="level__name">{level.name}</span>
                  {!level.available && <span className="level__note">Not yet available</span>}
                  {level.id === last && <span className="level__note">Played last</span>}
                </span>
                <span className="level__summary">{level.summary}</span>
              </span>
              <span className="level__emblem" aria-hidden="true" inert>
                {parseTiles(EMBLEMS[level.id]).map((kind, index) => (
                  <Tile
                    key={index}
                    kind={level.id === 'family' && index % 3 !== 0 ? undefined : kind}
                    faceDown={level.id === 'family' && index % 3 !== 0}
                    tabIndex={-1}
                  />
                ))}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}
