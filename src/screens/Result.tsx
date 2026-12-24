import { useEffect, useRef, type CSSProperties } from 'react';
import { Call } from '../components/Call';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import { tileName, type MissedWin, type RoundState, type Win } from '../rules';
import { Tile } from '../tiles/Tile';

const GROUP_NAMES = { sequence: 'Sequence', triplet: 'Triplet', kan: 'Kan' } as const;

function groupName(win: Win, index: number): string {
  const { reading } = win.score;
  if (reading.shape !== 'standard') return win.groups[index]!.length === 2 ? 'Pair' : '';
  const meld = reading.melds[index];
  return meld ? GROUP_NAMES[meld.type] : 'Pair';
}

function WinningHand({ win, showNames }: { win: Win; showNames: boolean }) {
  const tiles = win.groups.flat();
  return (
    <Roving className="reveal" label="Winning hand" count={tiles.length}>
      {(tabIndex) =>
        win.groups.map((group, index) => (
          <div className="reveal__group" key={index} data-group={index}>
            <div className="group">
              {group.map((tile) => (
                <Piece
                  key={tile.id}
                  tile={tile}
                  drawn={tile.id === win.winningTile.id}
                  showName={showNames}
                  tabIndex={tabIndex(tiles.indexOf(tile))}
                />
              ))}
            </div>
            <span className="reveal__label">{groupName(win, index)}</span>
          </div>
        ))
      }
    </Roving>
  );
}

function Scoring({ win }: { win: Win }) {
  const { score } = win;
  return (
    <>
      <p className="points-paid">
        <strong>{score.payment.each}</strong>
        <span>
          points from each opponent, {score.payment.total} in total
        </span>
      </p>
      <table className="yaku" aria-label="Yaku">
        <tbody>
          {score.yaku.map((yaku, index) => (
            <tr key={yaku.id} style={{ '--order': index } as CSSProperties}>
              <th scope="row">{yaku.name}</th>
              <td>{yaku.han} han</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ '--order': score.yaku.length } as CSSProperties}>
            <th scope="row">Total</th>
            <td>{score.han} han</td>
          </tr>
        </tfoot>
      </table>
      <p className="note">
        {score.yakuWithoutSelfDraw
          ? 'Had another player discarded your winning tile, this hand would still have had a yaku.'
          : 'Had another player discarded your winning tile, this hand would have had no yaku. You could only have won it by drawing the tile yourself.'}
      </p>
    </>
  );
}

function Missed({ missed, showNames }: { missed: readonly MissedWin[]; showNames: boolean }) {
  if (missed.length === 0) return null;
  return (
    <section className="missed" aria-label="Missed wins">
      <h2>{missed.length === 1 ? 'A win you passed by' : 'Wins you passed by'}</h2>
      <ul>
        {missed.map((miss) => (
          <li key={miss.turn}>
            <p>
              On draw {miss.turn} your hand was complete with {tileName(miss.winningTile.kind)}. You
              discarded {tileName(miss.discarded.kind)}.
            </p>
            <span className="missed__tiles">
              {miss.tiles.map((tile, index) => (
                <Tile
                  key={tile.id}
                  kind={tile.kind}
                  drawn={tile.id === miss.winningTile.id}
                  showName={showNames}
                  tabIndex={index === 0 ? 0 : -1}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Result({
  state,
  showNames,
  onAgain,
  onLevels,
}: {
  state: RoundState;
  showNames: boolean;
  onAgain: () => void;
  onLevels: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // To the heading, not to a button: a repeated key press must not start a new hand.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const { win } = state;
  return (
    <div className="result">
      <div className="result__head">
        <h2 ref={heading} tabIndex={-1} className="result__title">
          {win ? 'Your hand is complete' : 'The draws ran out'}
        </h2>
        {win && <Call word="Tsumo" />}
      </div>
      {win ? (
        <WinningHand win={win} showNames={showNames} />
      ) : (
        <Roving className="reveal reveal--unfinished" label="Your final hand" count={state.hand.length}>
          {(tabIndex) => (
            <div className="group">
              {state.hand.map((tile, index) => (
                <Piece key={tile.id} tile={tile} showName={showNames} tabIndex={tabIndex(index)} />
              ))}
            </div>
          )}
        </Roving>
      )}
      {win && <Scoring win={win} />}
      <div className="actions">
        <button type="button" className="button button--primary" onClick={onAgain}>
          Play again
        </button>
        <button type="button" className="button" onClick={onLevels}>
          Change level
        </button>
      </div>
      <Missed missed={state.missedWins} showNames={showNames} />
    </div>
  );
}
