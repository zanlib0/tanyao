import { useEffect, useRef, type CSSProperties } from 'react';
import { Call } from '../components/Call';
import { kanFaceDown, Kans } from '../components/Kans';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import {
  doraFromIndicator,
  revealedIndicators,
  revealedUradora,
  tileName,
  type MissedWin,
  type RoundState,
  type Tile as TileModel,
  type Win,
} from '../rules';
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
  const { reading } = win.score;
  return (
    <Roving className="reveal" label="Winning hand" count={tiles.length}>
      {(tabIndex) => {
        const groups = win.groups.map((group, index) => (
          <div className="reveal__group" key={index} data-group={index}>
            <div className="group">
              {group.map((tile, at) => (
                <Piece
                  key={tile.id}
                  tile={tile}
                  faceDown={group.length === 4 && kanFaceDown(at)}
                  drawn={tile.id === win.winningTile.id}
                  showName={showNames}
                  tabIndex={tabIndex(tiles.indexOf(tile))}
                />
              ))}
            </div>
            <span className="reveal__label">{groupName(win, index)}</span>
          </div>
        ));
        // In a long hand the pair wraps with the last meld, never on its own.
        if (reading.shape !== 'standard' || reading.melds.length < 4) return groups;
        return [
          ...groups.slice(0, -2),
          <div className="reveal__tail" key="tail">
            {groups.slice(-2)}
          </div>,
        ];
      }}
    </Roving>
  );
}

function Indicators({
  label,
  tiles,
  hidden,
  showNames,
}: {
  label: string;
  tiles: readonly TileModel[];
  /** Turned over only now. */
  hidden?: boolean;
  showNames: boolean;
}) {
  return (
    <div
      className={hidden ? 'indicators__item indicators__item--turned' : 'indicators__item'}
      role="group"
      aria-label={`${label} indicators`}
    >
      <span>{label} indicator</span>
      {tiles.map((tile) => (
        <span className="indicators__row" key={tile.id}>
          <Piece tile={tile} showName={showNames} />
          <span>for {tileName(doraFromIndicator(tile.kind))}</span>
        </span>
      ))}
    </div>
  );
}

function Scoring({ win, uradora }: { win: Win; uradora: boolean }) {
  const { score } = win;
  const rows = [
    ...score.yaku.map(({ name, han, times, yakuman }) => ({
      name: times > 1 ? `${name} × ${times}` : name,
      value: yakuman ? 'Yakuman' : `${han} han`,
    })),
    ...(score.dora > 0 ? [{ name: 'Dora', value: `${score.dora} han` }] : []),
    // Listed even at nothing once turned over, so it is seen to have been counted.
    ...(uradora && !score.yakuman ? [{ name: 'Uradora', value: `${score.uradora} han` }] : []),
  ];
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
          {rows.map((row, index) => (
            <tr key={row.name} style={{ '--order': index } as CSSProperties}>
              <th scope="row">{row.name}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ '--order': rows.length } as CSSProperties}>
            <th scope="row">Total</th>
            <td>{score.han} han</td>
          </tr>
        </tfoot>
      </table>
      {score.yakuman > 0 && (
        <p className="note">
          {score.yakuman > 1 ? 'Several yakuman still count as 14 han.' : 'A yakuman counts as 14 han.'}{' '}
          Other yaku and dora are not added to it.
        </p>
      )}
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
          <li key={`${miss.turn} ${miss.kan ?? 'discard'}`}>
            <p>
              On draw {miss.turn} your hand was complete with {tileName(miss.winningTile.kind)}. You{' '}
              {miss.discarded
                ? `discarded ${tileName(miss.discarded.kind)}`
                : `declared a Kan of ${tileName(miss.kan!)}`}
              .
            </p>
            <span className="missed__tiles">
              {miss.kans.map((kan) => (
                <span className="group missed__kan" key={kan[0]!.id}>
                  {kan.map((tile, index) => (
                    <Tile
                      key={tile.id}
                      kind={kanFaceDown(index) ? undefined : tile.kind}
                      faceDown={kanFaceDown(index)}
                      showName={showNames}
                      tabIndex={-1}
                    />
                  ))}
                </span>
              ))}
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
  const dora = revealedIndicators(state);
  const uradora = revealedUradora(state);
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
        <Roving
          className="reveal reveal--unfinished"
          label="Your final hand"
          count={state.hand.length + state.kans.length * 4}
        >
          {(tabIndex) => (
            <>
              <div className="group">
                {state.hand.map((tile, index) => (
                  <Piece key={tile.id} tile={tile} showName={showNames} tabIndex={tabIndex(index)} />
                ))}
              </div>
              <Kans
                kans={state.kans}
                showNames={showNames}
                tabIndex={(index) => tabIndex(state.hand.length + index)}
              />
            </>
          )}
        </Roving>
      )}
      {dora.length > 0 && (
        <div className="indicators">
          <Indicators label="Dora" tiles={dora} showNames={showNames} />
          {uradora.length > 0 && (
            <Indicators label="Uradora" tiles={uradora} hidden showNames={showNames} />
          )}
        </div>
      )}
      {win && <Scoring win={win} uradora={uradora.length > 0} />}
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
