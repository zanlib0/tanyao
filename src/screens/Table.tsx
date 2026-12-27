import { useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Call } from '../components/Call';
import { KanChoice } from '../components/KanChoice';
import { Kans } from '../components/Kans';
import { NamesSwitch } from '../components/NamesSwitch';
import { Piece } from '../components/Piece';
import { Reference } from '../components/Reference';
import { moveTo, reconcile } from '../game/order';
import { useFeedback } from '../game/useFeedback';
import { useRound } from '../game/useRound';
import { useTravel } from '../motion/travel';
import {
  comingDraws,
  drawsLeft,
  newestOpponentDiscards,
  revealedIndicators,
  ROUND_WIND,
  tileName,
  WIND_TILES,
  windName,
  type Deal,
  type LevelConfig,
  type RoundState,
} from '../rules';
import { NamesOnHover } from '../tiles/names';
import { Tile } from '../tiles/Tile';
import { Hand } from './Hand';
import { Result } from './Result';
import { Opponents } from './Opponents';
import { PER_ROW, River } from './River';

const drawsText = (left: number) => (left === 0 ? 'Last draw' : `${left} left`);

/** Heard without the wall in sight, so said in full. */
const spokenDraws = (left: number) =>
  left === 0 ? 'Last draw' : `${left} ${left === 1 ? 'draw' : 'draws'} left`;

const MISSED = 'Missed win';

/** The same words for every turn, so they can never hint. */
function announcement(state: RoundState): string {
  if (state.phase !== 'awaiting-discard') return '';
  const last = state.discards.at(-1);
  const kan = state.rinshan ? state.kans.at(-1) : undefined;
  return [
    kan && `Kan of ${tileName(kan[0]!.kind)}.`,
    kan && state.level.kanDora && `New dora indicator ${tileName(revealedIndicators(state).at(-1)!.kind)}.`,
    !kan && last && `Discarded ${tileName(last.tile.kind)}.`,
    ...(kan
      ? []
      : newestOpponentDiscards(state).map(({ seat, tile }) => `${windName(seat)} ${tileName(tile.kind)}.`)),
    state.drawn && `${kan ? 'Replacement tile' : 'Drew'} ${tileName(state.drawn.kind)}.`,
    `${spokenDraws(drawsLeft(state))}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Table({
  level,
  deal,
  onNamesOnHover,
  onAgain,
  onLevels,
}: {
  level: LevelConfig;
  deal: Deal;
  onNamesOnHover: (on: boolean) => void;
  onAgain: () => void;
  onLevels: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const travel = useTravel(root);
  const { feedback, hit, moved } = useFeedback();
  const onMove = useCallback(
    (before: RoundState, after: RoundState) => {
      travel();
      moved(before, after);
    },
    [travel, moved],
  );
  const { state, notice, dispatch, dismiss } = useRound(level, deal, onMove);
  const namesOnHover = useContext(NamesOnHover);
  const missed = feedback?.type === 'win' ? feedback : null;
  const better = feedback?.type === 'best' ? feedback : null;
  const kanButton = useRef<HTMLButtonElement>(null);
  /** Focus goes back to "Kan" when the choice closes, chosen or cancelled. */
  const kanChoiceClosed = useRef(false);
  const [guide, setGuide] = useState(false);
  /** The player's own order, from the deal on. A new object each time it is set. */
  const [arrangement, setArrangement] = useState(() => ({
    order: deal.hand.map((tile) => tile.id),
  }));
  const order = reconcile(
    arrangement.order,
    state.hand.map((tile) => tile.id),
    state.drawn?.id ?? null,
  );
  // Kept as soon as play changes it, so the next change builds on it.
  if (order.join() !== arrangement.order.join()) setArrangement({ order });
  /** Where the last move from the keyboard took a tile, until play goes on. */
  const [spoken, setSpoken] = useState<{ text: string; drawn: number | undefined } | null>(null);
  const arrange = (id: number, to: number | null, say?: string) => {
    if (say) setSpoken({ text: say, drawn: state.drawn?.id });
    travel('arrange');
    setArrangement(({ order: from }) => ({ order: to === null ? [...from] : moveTo(from, id, to) }));
  };
  const over = state.phase === 'won' || state.phase === 'drawn-out';
  const left = drawsLeft(state);
  /** The most any seat has, so that the table is the same for every seat. */
  const mostDraws = Math.max(...Object.values(level.draws));
  const indicators = revealedIndicators(state);
  const choice = notice?.reason.code === 'kan-choose' ? notice.reason.kinds : null;
  const replacements = state.deal.replacements.slice(state.kans.length);

  // A new hand starts at the top, wherever the last page was scrolled to.
  // A block body: in newer browsers scrollTo returns a promise, which is not a cleanup.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useLayoutEffect(() => {
    if (choice || !kanChoiceClosed.current) return;
    kanChoiceClosed.current = false;
    kanButton.current?.focus();
  }, [choice]);

  return (
    <main
      ref={root}
      className={[
        'table',
        level.melds > 3 && 'table--long',
        level.opponents > 0 ? 'table--opponents' : 'table--alone',
        // Three Kans or more leave a hand that fits on one line everywhere.
        state.kans.length > 2 && 'table--short',
        over && 'table--over',
      ]
        .filter(Boolean)
        .join(' ')}
      // A Kan is four tiles where three were, and stands a little apart.
      style={
        {
          '--hand-size': level.handSize,
          // For a hand in two rows: half of it, the drawn tile included.
          '--per-row': Math.ceil((level.handSize + 1) / 2),
          '--row-tiles': level.handSize + state.kans.length * 1.5,
          // Each Kan takes three tiles' places out of the hand.
          '--row-hand': level.handSize - state.kans.length * 3,
          '--draws': mostDraws,
          '--river-rows': Math.ceil(mostDraws / PER_ROW),
        } as React.CSSProperties
      }
      // A held key must not discard tile after tile.
      onKeyDownCapture={(event) => {
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}
    >
      <header className="bar">
        <div className="bar__start">
          <button
            type="button"
            className="button button--quiet"
            aria-label="Levels"
            onClick={onLevels}
          >
            <svg className="bar__arrow" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M17 10H4M9.5 4 3.5 10l6 6" />
            </svg>
          </button>
          <h1 className="bar__name">
            <span>{level.name}</span>
          </h1>
        </div>

        <div className="status" style={{ '--indicators': indicators.length } as React.CSSProperties}>
          {level.seats.length > 1 &&
            (
              [
                ['Seat', deal.seat],
                ['Round', ROUND_WIND],
              ] as const
            ).map(([label, wind]) => (
              <div className="status__item" role="group" aria-label={`${label} wind`} key={label}>
                <Tile kind={WIND_TILES[wind]} />
                <span className="status__label">{label}</span>
              </div>
            ))}
          {!over && indicators.length > 0 && (
            <div className="status__item status__dora" role="group" aria-label="Dora indicators">
              <div className="status__tiles">
                {indicators.map((tile) => (
                  <Piece key={tile.id} tile={tile} />
                ))}
              </div>
              {/* Never just "Dora": the dora is the tile after the one shown. */}
              <span className="status__label" aria-hidden="true">
                Dora &gt;
              </span>
            </div>
          )}
        </div>

        <div className="bar__end">
          <NamesSwitch on={namesOnHover} onChange={onNamesOnHover} />
          <button type="button" className="button button--quiet" onClick={() => setGuide(true)}>
            Guide
          </button>
        </div>
      </header>

      {over ? (
        <Result
          state={state}
          onAgain={onAgain}
          onGuide={() => setGuide(true)}
        />
      ) : (
        <>
          <div className="wall">
            <div className="wall__tiles" aria-hidden="true">
              {comingDraws(state).map((tile) => (
                <Piece key={tile.id} tile={tile} faceDown />
              ))}
            </div>
            <div className="wall__foot">
              <p className="wall__count">{drawsText(left)}</p>
              {level.closedKan && (
                <div
                  className={
                    replacements.length > 0 ? 'wall__dead' : 'wall__dead wall__dead--empty'
                  }
                  aria-hidden="true"
                >
                  <span>Kan</span>
                  <div className="wall__replacements">
                    {replacements.map((tile) => (
                      <Piece key={tile.id} tile={tile} faceDown />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {level.opponents > 0 ? (
            <div className="rivers">
              <Opponents state={state} />
              <div className="own">
                <span className="rivers__name" aria-hidden="true">
                  You
                </span>
                <River discards={state.discards} />
              </div>
            </div>
          ) : (
            <River discards={state.discards} />
          )}
          {state.riichi && state.riichi.turn === state.discards.at(-1)?.turn && <Call word="Riichi" />}
          {state.rinshan && <Call key={state.kans.length} word="Kan" />}

          <div className="near">
            <p className="message" role="status">
              {notice ? (
                <span key={notice.id}>{notice.text}</span>
              ) : missed && !missed.leaving ? (
                <span>{MISSED}</span>
              ) : state.choosingRiichi ? (
                <span>Choose a discard</span>
              ) : (
                <>
                  {/* Seen in the dimmed tiles. */}
                  {state.riichi && <span className="visually-hidden">Hand locked</span>}
                  {/* Said with the best tile, below. */}
                  {better?.reason && (
                    <span
                      key={hit?.id}
                      className={better.leaving ? 'reason reason--leaving' : 'reason'}
                      aria-hidden="true"
                    >
                      {better.reason}
                    </span>
                  )}
                </>
              )}
            </p>
            <div className="holding">
              <Hand
                hand={state.hand}
                drawn={state.drawn}
                order={order}
                locked={state.riichi !== null}
                best={better}
                onArrange={arrange}
                onDiscard={(tile) => dispatch({ type: 'discard', tileId: tile.id })}
              />
              {state.kans.length > 0 && (
                <div className="kans">
                  <Kans kans={state.kans} />
                </div>
              )}
            </div>
            {choice ? (
              <KanChoice
                kinds={choice}
                onChoose={(kind) => {
                  kanChoiceClosed.current = true;
                  dispatch({ type: 'kan', kind });
                }}
                onCancel={() => {
                  kanChoiceClosed.current = true;
                  dismiss();
                }}
              />
            ) : (
              <div className="actions">
                <button
                  type="button"
                  className="button button--call"
                  onClick={() =>
                    dispatch({ type: state.choosingRiichi ? 'cancel-riichi' : 'riichi' })
                  }
                >
                  {state.choosingRiichi ? 'Cancel Riichi' : 'Riichi'}
                </button>
                {level.closedKan && (
                  <button
                    ref={kanButton}
                    type="button"
                    className="button button--call button--kan"
                    onClick={() => dispatch({ type: 'kan' })}
                  >
                    Kan
                  </button>
                )}
                <button
                  type="button"
                  className={[
                    'button button--call button--win',
                    missed && 'button--missed',
                    missed?.leaving && 'button--missed-leaving',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => dispatch({ type: 'win' })}
                >
                  Win
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <p className="visually-hidden" aria-live="polite">
        {spoken && spoken.drawn === state.drawn?.id ? spoken.text : announcement(state)}
      </p>
      <p className="visually-hidden feedback-said" aria-live="polite">
        {/* A missed win is already said by the message, while there is one. */}
        {better
          ? `Best was ${better.names}${better.reason ? `. ${better.reason}` : ''}`
          : missed && over
            ? MISSED
            : ''}
      </p>
      {hit && (
        <div key={hit.id} className={hit.again ? 'hit hit--again' : 'hit'} aria-hidden="true" />
      )}
      {guide && <Reference level={level} onClose={() => setGuide(false)} />}
    </main>
  );
}
