import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  DORA_EXAMPLES,
  KAN_EXAMPLE,
  TIMING_YAKU,
  SEVEN_PAIRS_EXAMPLE,
  shapeExample,
  THIRTEEN_ORPHANS_EXAMPLE,
  WIND_DORA_EXAMPLE,
  WIND_EXAMPLE,
  YAKU_RULES,
  yakuExample,
  yakuExplanation,
  type LevelConfig,
  type YakuId,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { FuGuide } from './FuGuide';
import { HanTable, WhoPays } from './HanTable';
import { DoraPair } from './DoraPair';
import { TileGroups } from './TileGroups';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four'];

/** Arrow keys walk along the tiles of one example. */
function walk(event: KeyboardEvent<HTMLElement>) {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  const row = (event.target as HTMLElement).closest('.groups');
  if (!step || !row) return;
  const tiles = [...row.querySelectorAll<HTMLElement>('.tile')];
  event.preventDefault();
  tiles[(tiles.indexOf(event.target as HTMLElement) + step + tiles.length) % tiles.length]?.focus();
}

function worthOfYaku(level: LevelConfig, id: YakuId): string {
  const { han, yakuman } = YAKU_RULES[id]!;
  if (!yakuman) return `${han} han`;
  return level.scoring === 'fu' ? 'Yakuman' : 'Yakuman, 14 han';
}

/** The level's yaku by what they are worth, least first, and then those that depend on when the win comes. */
function yakuGroups(level: LevelConfig) {
  const value = (id: YakuId) => (YAKU_RULES[id]!.yakuman ? Infinity : YAKU_RULES[id]!.han);
  const built = level.yaku.filter((id) => !TIMING_YAKU.includes(id));
  const byValue = [...new Set(built.map(value))]
    .sort((a, b) => a - b)
    .map((han) => {
      const ids = built.filter((id) => value(id) === han);
      return { title: worthOfYaku(level, ids[0]!), ids, timing: false };
    });
  const timing = level.yaku.filter((id) => TIMING_YAKU.includes(id));
  return timing.length > 0 ? [...byValue, { title: 'Timing yaku', ids: timing, timing: true }] : byValue;
}

/** The level's shape, yaku and points. Mounted only while open. */
export function Reference({
  level,
  onClose,
}: {
  level: LevelConfig;
  onClose: () => void;
}) {
  const winds = level.seats.length > 1;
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
          <h3>Winning hand</h3>
          <p>{WORDS[level.melds]} groups and a pair</p>
          <TileGroups notation={shapeExample(level)} />
          {level.sevenPairs && (
            <>
              <p>or seven pairs</p>
              <TileGroups notation={SEVEN_PAIRS_EXAMPLE} />
            </>
          )}
          {level.thirteenOrphans && (
            <>
              <p>or thirteen orphans</p>
              {/* Set close together: it has no groups. */}
              <TileGroups notation={THIRTEEN_ORPHANS_EXAMPLE.replaceAll(' ', '')} />
            </>
          )}
        </section>

        {winds && (
          <section>
            <h3>Winds</h3>
            <TileGroups notation={WIND_EXAMPLE} />
            <p>Your seat changes each hand. The prevalent wind is always East.</p>
          </section>
        )}

        {level.opponents > 0 && (
          <>
            <section>
              <h3>Ron</h3>
              <p>
                When you are ready and an opponent discards a tile that completes your hand, you can win
                with it, until you discard or declare kan. It needs a yaku, and dora are not one.
              </p>
            </section>
            <section>
              <h3>Furiten</h3>
              <p>
                You cannot ron while any tile that would complete your hand is among your own discards.
                If you pass up a win after riichi, you cannot ron for the rest of the hand. You can
                still win by drawing.
              </p>
            </section>
          </>
        )}

        {level.dora && (
          <section>
            <h3>Dora</h3>
            <ul className="dora-guide">
              {[...DORA_EXAMPLES, ...(winds ? [WIND_DORA_EXAMPLE] : [])].map(([indicator, dora]) => (
                <li key={indicator}>
                  <DoraPair dora={dora}>
                    <Tile kind={indicator} />
                  </DoraPair>
                </li>
              ))}
            </ul>
            <p>
              The tile after the face-up indicator is the <strong>dora</strong>. Each one in a winning
              hand adds 1 han, but is not a yaku. Riichi wins also turn over uradora.
            </p>
          </section>
        )}

        {level.closedKan && (
          <section>
            <h3>Closed Kan</h3>
            <TileGroups notation={KAN_EXAMPLE.replace(/^./, (rank) => rank.repeat(4))} />
            <p>
              Counts as a triplet. You draw a replacement
              {level.kanDora && ' and turn over another indicator'}.
            </p>
          </section>
        )}

        <section>
          <h3>Yaku</h3>
          {yakuGroups(level).map(({ title, ids, timing }) => (
            <section key={title} className="yaku-guide">
              <h4>{title}</h4>
              {timing && <p>Any winning hand will do.</p>}
              <ul>
                {ids.map((id) => (
                  <li key={id}>
                    <h5>
                      {YAKU_RULES[id]?.name}
                      {/* No heading over these says what they are worth. */}
                      {timing && (
                        <>
                          {' '}
                          <span>{worthOfYaku(level, id)}</span>
                        </>
                      )}
                    </h5>
                    {!timing && <TileGroups notation={yakuExample(level, id)} />}
                    <p>{yakuExplanation(level, id)}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>

        {level.scoring === 'fu' ? <FuGuide /> : (
          <section>
            <h3>Points</h3>
            <HanTable />
            <WhoPays />
          </section>
        )}
      </div>
    </dialog>
  );
}
