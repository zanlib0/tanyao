import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  DORA_EXAMPLES,
  HAN_TABLE,
  SEVEN_PAIRS_EXAMPLE,
  shapeExample,
  YAKU_REFERENCE,
  YAKU_RULES,
  yakuExample,
  type LevelConfig,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { TileGroups } from './TileGroups';

const WORDS = ['no', 'one', 'two', 'three', 'four'];

/** Arrow keys walk along the tiles of one example. */
function walk(event: KeyboardEvent<HTMLElement>) {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  const row = (event.target as HTMLElement).closest('.groups');
  if (!step || !row) return;
  const tiles = [...row.querySelectorAll<HTMLElement>('.tile')];
  event.preventDefault();
  tiles[(tiles.indexOf(event.target as HTMLElement) + step + tiles.length) % tiles.length]?.focus();
}

/** The level's shape, yaku and points. Mounted only while open. */
export function Reference({
  level,
  showNames,
  onClose,
}: {
  level: LevelConfig;
  showNames: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    element.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="reference-title"
      tabIndex={-1}
      onClose={onClose}
      onKeyDown={walk}
      // A click on the backdrop lands on the dialog itself.
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div className="sheet__inner">
        <header className="sheet__head">
          <h2 id="reference-title">{level.name} guide</h2>
          <button type="button" className="button button--quiet" onClick={() => dialog.current!.close()}>
            Close
          </button>
        </header>

        <section>
          <h3>A winning hand</h3>
          <p>
            {WORDS[level.melds]!.replace(/^./, (c) => c.toUpperCase())} melds and a pair. A meld is
            three in a row in one suit, or three of the same tile.
          </p>
          <TileGroups notation={shapeExample(level)} showNames={showNames} />
          {level.sevenPairs && (
            <>
              <p>Seven different pairs also win.</p>
              <TileGroups notation={SEVEN_PAIRS_EXAMPLE} showNames={showNames} />
            </>
          )}
        </section>

        {level.dora && (
          <section>
            <h3>Dora</h3>
            <p>
              The dora is the tile after the indicator: 9 goes back to 1, and the dragons run Green,
              Red, White, then Green again. Each one in your hand adds 1 han, but it is not a yaku. A
              win after Riichi also turns over the uradora indicator.
            </p>
            <ul className="dora-guide">
              {DORA_EXAMPLES.map(([indicator, dora]) => (
                <li key={indicator}>
                  <Tile kind={indicator} showName={showNames} />
                  <span>means</span>
                  <Tile kind={dora} showName={showNames} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3>Yaku</h3>
          <p>What a hand scores for. Each is worth a number of han.</p>
          <ul className="yaku-guide">
            {level.yaku.map((id) => (
              <li key={id}>
                <h4>
                  {YAKU_RULES[id]?.name} <span className="han">{YAKU_RULES[id]?.han} han</span>
                </h4>
                <p>{YAKU_REFERENCE[id]?.explanation}</p>
                <TileGroups notation={yakuExample(level, id)} showNames={showNames} />
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Points</h3>
          <p>What each of three opponents pays.</p>
          <table className="points">
            <thead>
              <tr>
                <th scope="col">Han</th>
                <th scope="col">Each pays</th>
              </tr>
            </thead>
            <tbody>
              {[...HAN_TABLE].reverse().map(([han, points], index, rows) => {
                const next = rows[index + 1]?.[0];
                const range = !next ? `${han}+` : next - han > 1 ? `${han}–${next - 1}` : `${han}`;
                return (
                  <tr key={han}>
                    <th scope="row">{range}</th>
                    <td>{points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </dialog>
  );
}
