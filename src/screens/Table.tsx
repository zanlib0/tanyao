import { useRef, useState } from 'react';
import { Call } from '../components/Call';
import { NamesSwitch } from '../components/NamesSwitch';
import { Piece } from '../components/Piece';
import { Reference } from '../components/Reference';
import { useRound } from '../game/useRound';
import { useTravel } from '../motion/travel';
import {
  drawsLeft,
  revealedIndicators,
  tileName,
  WIND_TILES,
  type Deal,
  type LevelConfig,
  type RoundState,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { Hand } from './Hand';
import { Result } from './Result';
import { River } from './River';

const drawsText = (left: number) =>
  left === 0 ? 'This is your last draw' : `${left} ${left === 1 ? 'draw' : 'draws'} left`;

/** The same words for every turn, so they can never hint. */
function announcement(state: RoundState): string {
  if (state.phase !== 'awaiting-discard') return '';
  const last = state.discards.at(-1);
  return [
    last && `Discarded ${tileName(last.tile.kind)}.`,
    state.drawn && `Drew ${tileName(state.drawn.kind)}.`,
    `${drawsText(drawsLeft(state))}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Table({
  level,
  deal,
  showNames,
  onShowNames,
  onAgain,
  onLevels,
}: {
  level: LevelConfig;
  deal: Deal;
  showNames: boolean;
  onShowNames: (on: boolean) => void;
  onAgain: () => void;
  onLevels: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const travel = useTravel(root);
  const { state, notice, dispatch } = useRound(level, deal, travel);
  const [guide, setGuide] = useState(false);
  const over = state.phase === 'won' || state.phase === 'drawn-out';
  const left = drawsLeft(state);
  const indicators = revealedIndicators(state);

  return (
    <main
      ref={root}
      className={[
        'table',
        level.melds > 3 && 'table--long',
        over && 'table--over',
        showNames && 'table--named',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ '--hand-size': level.handSize } as React.CSSProperties}
      // A held key must not discard tile after tile.
      onKeyDownCapture={(event) => {
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}
    >
      <header className="bar">
        <button type="button" className="button button--quiet" onClick={onLevels}>
          Levels
        </button>
        <h1>{level.name}</h1>
        <button type="button" className="button button--quiet" onClick={() => setGuide(true)}>
          Guide
        </button>
      </header>

      <div className="status">
        {level.seats.length > 1 && (
          <div className="status__item">
            <span>Seat</span>
            <Tile kind={WIND_TILES[deal.seat]} showName={showNames} />
          </div>
        )}
        {!over && indicators.length > 0 && (
          <div className="status__item" role="group" aria-label="Dora indicators">
            <span>Dora indicators</span>
            {indicators.map((tile) => (
              <Piece key={tile.id} tile={tile} showName={showNames} />
            ))}
          </div>
        )}
        <NamesSwitch
          on={showNames}
          onChange={(on) => {
            travel();
            onShowNames(on);
          }}
        />
      </div>

      {over ? (
        <Result state={state} showNames={showNames} onAgain={onAgain} onLevels={onLevels} />
      ) : (
        <>
          <div className="wall">
            <div className="wall__tiles" aria-hidden="true">
              {state.live.slice(0, left).map((tile) => (
                <Piece key={tile.id} tile={tile} faceDown />
              ))}
            </div>
            <p className="wall__count">{drawsText(left)}</p>
          </div>

          <River discards={state.discards} showNames={showNames} />
          {state.riichi && state.riichi.turn === state.discards.at(-1)?.turn && <Call word="Riichi" />}

          <div className="near">
            <p className="message" role="status">
              {notice ? (
                <span key={notice.id}>{notice.text}</span>
              ) : state.choosingRiichi ? (
                <span>Riichi: now choose the tile to discard.</span>
              ) : state.riichi ? (
                <span>Riichi declared. Your hand is locked.</span>
              ) : null}
            </p>
            <Hand
              hand={state.hand}
              drawn={state.drawn}
              showNames={showNames}
              onDiscard={(tile) => dispatch({ type: 'discard', tileId: tile.id })}
            />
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
              <button type="button" className="button button--call" onClick={() => dispatch({ type: 'win' })}>
                Win
              </button>
            </div>
          </div>
        </>
      )}

      <p className="visually-hidden" aria-live="polite">
        {announcement(state)}
      </p>
      {guide && <Reference level={level} showNames={showNames} onClose={() => setGuide(false)} />}
    </main>
  );
}
