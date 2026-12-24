import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  DORA_EXAMPLES,
  HAN_TABLE,
  KAN_EXAMPLE,
  SEVEN_PAIRS_EXAMPLE,
  shapeExample,
  THIRTEEN_ORPHANS_EXAMPLE,
  WIND_DORA_EXAMPLE,
  WIND_EXAMPLE,
  YAKU_REFERENCE,
  YAKU_RULES,
  yakuExample,
  type LevelConfig,
  type YakuId,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { kanFaceDown } from './Kans';
import { FuGuide } from './FuGuide';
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

function besideNote(level: LevelConfig, id: YakuId) {
  const beside = YAKU_REFERENCE[id]?.beside;
  return beside && level.yaku.includes(beside.yaku) ? beside.note : null;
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
          <h3>A winning hand</h3>
          <p>
            {WORDS[level.melds]!.replace(/^./, (c) => c.toUpperCase())} melds and a pair. A meld is
            three in a row in one suit, or three of the same tile.
          </p>
          <TileGroups notation={shapeExample(level)} />
          {level.sevenPairs && (
            <>
              <p>Seven different pairs also win.</p>
              <TileGroups notation={SEVEN_PAIRS_EXAMPLE} />
            </>
          )}
          {level.thirteenOrphans && (
            <>
              <p>
                So do Thirteen Orphans: one of each 1, 9, wind and dragon, and a second of any one
                of them.
              </p>
              <TileGroups notation={THIRTEEN_ORPHANS_EXAMPLE} />
            </>
          )}
        </section>

        <section>
          <h3>Arranging your hand</h3>
          <p>
            Your tiles stay as they were dealt, as at a real table. Drag a tile to move it, or focus
            it and press Shift with the Left or Right arrow. A press on a tile still discards it.
          </p>
        </section>

        <section>
          <h3>Tile names</h3>
          <p>
            Turn on Names on hover to ask a tile its name: point at it, focus it with the keyboard,
            or press and hold it on a touch screen. Pressing and holding never discards.
          </p>
        </section>

        <section>
          <h3>After a discard</h3>
          <p>
            If it was not the best one, the edges of the screen flash red and the tile that should
            have gone is marked Best for a moment. If you gave up a complete hand, the Win button is
            marked instead. Nothing is pointed out before you discard.
          </p>
        </section>

        <section>
          <h3>Reviewing your discards</h3>
          <p>
            After a hand, each discard is measured by the useful tiles it kept: the unseen tiles that
            would bring you closer to ready. Ready means one tile would complete your hand. A step
            back leaves you further from ready than you needed to be.
          </p>
          <p>
            The usual terms are ukeire for useful tiles, tenpai for ready, and shanten for how far
            from ready you are.
          </p>
          <p>
            This counts only the next useful tile. Experienced players sometimes step back for a
            better wait or a more valuable hand.
          </p>
        </section>

        {winds && (
          <section>
            <h3>Winds</h3>
            <p>
              The four wind tiles each show one character. In turn order they are East, South, West
              and North. Winds and dragons are the honours: they make triplets and pairs, never
              sequences.
            </p>
            <TileGroups notation={WIND_EXAMPLE} />
            <ul className="wind-guide">
              <li>
                <strong>Seat wind</strong> is where you sit, a new one each hand.
              </li>
              <li>
                <strong>Round wind</strong> is always East here.
              </li>
              <li>
                A triplet of either is Yakuhai. A pair of either rules out Pinfu.
              </li>
              <li>East and South get one draw more than West and North.</li>
            </ul>
          </section>
        )}

        {level.dora && (
          <section>
            <h3>Dora</h3>
            <p>
              The dora is the tile after the indicator: 9 goes back to 1, and the dragons run Green,
              Red, White, then Green again.
              {winds && ' The winds run East, South, West, North, then East again.'} Each one in your hand adds 1 han, but it is not a yaku. A
              win after Riichi also turns over the uradora indicator.
              {level.kanDora && ' Every Kan turns over one more indicator, and one more uradora.'}
            </p>
            <ul className="dora-guide">
              {[...DORA_EXAMPLES, ...(winds ? [WIND_DORA_EXAMPLE] : [])].map(([indicator, dora]) => (
                <li key={indicator}>
                  <Tile kind={indicator} />
                  <span>means</span>
                  <Tile kind={dora} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {level.closedKan && (
          <section>
            <h3>Closed Kan</h3>
            <p>
              Four identical tiles in your hand can be declared as a Kan. It counts as a triplet, and
              you take a replacement tile that does not use up a draw. You need at least one draw
              remaining. After Riichi, only the tile you just drew can make a Kan, and only if your
              winning tiles stay the same. The middle two are turned face down:
            </p>
            <span className="groups">
              <span className="group">
                {[0, 1, 2, 3].map((index) => (
                  <Tile
                    key={index}
                    kind={kanFaceDown(index) ? undefined : KAN_EXAMPLE}
                    faceDown={kanFaceDown(index)}
                  />
                ))}
              </span>
            </span>
          </section>
        )}

        <section>
          <h3>Yaku</h3>
          <p>
            What a hand scores for. Each is worth a number of han.
            {level.yaku.some((id) => YAKU_RULES[id]?.yakuman) &&
              (level.scoring === 'fu'
                ? ' A yakuman is the rare best: it has a fixed value of its own, several add up, and other yaku and dora are not added.'
                : ' A yakuman is the rare best: it counts as 14 han, and other yaku and dora are not added to it.')}
          </p>
          <ul className="yaku-guide">
            {level.yaku.map((id) => (
              <li key={id}>
                <h4>
                  {YAKU_RULES[id]?.name}{' '}
                  <span className="han">
                    {YAKU_RULES[id]?.yakuman ? 'Yakuman' : `${YAKU_RULES[id]?.han} han`}
                  </span>
                </h4>
                <p>{YAKU_REFERENCE[id]?.explanation}</p>
                {besideNote(level, id) && <p>{besideNote(level, id)}</p>}
                <TileGroups notation={yakuExample(level, id)} />
              </li>
            ))}
          </ul>
        </section>

        {level.scoring === 'fu' ? <FuGuide /> : (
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
        )}
      </div>
    </dialog>
  );
}
