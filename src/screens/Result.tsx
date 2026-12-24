import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Call } from '../components/Call';
import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import { useReviewHistory } from '../game/useReviewHistory';
import {
  doraFromIndicator,
  revealedIndicators,
  revealedUradora,
  reviewRound,
  tileName,
  type RoundState,
  type Tile as TileModel,
  type Win,
  type Wind,
} from '../rules';
import { FuWorking } from './FuWorking';
import { Review } from './Review';
import { ReviewSummary } from './ReviewSummary';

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
      <span>
        {label} {tiles.length > 1 ? 'indicators' : 'indicator'}
      </span>
      <span className={tiles.length > 1 ? 'indicators__list indicators__list--many' : 'indicators__list'}>
      {tiles.map((tile) => (
        <span className="indicators__row" key={tile.id}>
          <Piece tile={tile} showName={showNames} />
          <span>for {tileName(doraFromIndicator(tile.kind))}</span>
        </span>
      ))}
      </span>
    </div>
  );
}

function Scoring({
  win,
  seat,
  uradora,
  after,
}: {
  win: Win;
  seat: Wind;
  uradora: boolean;
  /** What follows the scoring, given its place in the order things appear. */
  after: (order: number) => ReactNode;
}) {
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
  const withoutSelfDraw = score.yakuWithoutSelfDraw
    ? 'Had another player discarded your winning tile, this hand would still have had a yaku.'
    : 'Had another player discarded your winning tile, this hand would have had no yaku. You could only have won it by drawing the tile yourself.';
  // Only a level with fu works out base points.
  if (score.base !== undefined) {
    return (
      <FuWorking score={score} seat={seat} rows={rows} note={withoutSelfDraw} after={after} />
    );
  }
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
      <p className="note">{withoutSelfDraw}</p>
      {after(0)}
    </>
  );
}

export function Result({
  state,
  showNames,
  onAgain,
  onLevels,
  onGuide,
}: {
  state: RoundState;
  showNames: boolean;
  onAgain: () => void;
  onLevels: () => void;
  onGuide: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // To the heading, not to a button: a repeated key press must not start a new hand.
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  // Looked back on only now that the hand is over.
  const review = useMemo(() => reviewRound(state), [state]);
  const { reviewing, open, close } = useReviewHistory();
  const reviewButton = useRef<HTMLButtonElement>(null);
  const reviewed = useRef(false);
  // Back from the review, to where it was opened from and nowhere else.
  useLayoutEffect(() => {
    if (!reviewing && reviewed.current) reviewButton.current?.focus({ preventScroll: true });
    reviewed.current = reviewing;
  }, [reviewing]);

  const { win } = state;
  const summary = (order: number) => (
    <ReviewSummary review={review} order={order} button={reviewButton} onReview={open} />
  );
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
        <GroupedHand win={win} label="Winning hand" showNames={showNames} />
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
      {win ? (
        <Scoring win={win} seat={state.deal.seat} uradora={uradora.length > 0} after={summary} />
      ) : (
        summary(0)
      )}
      <div className="actions">
        <button type="button" className="button button--primary" onClick={onAgain}>
          Play again
        </button>
        <button type="button" className="button" onClick={onLevels}>
          Change level
        </button>
      </div>
      {reviewing && (
        <Review review={review} showNames={showNames} onBack={close} onGuide={onGuide} />
      )}
    </div>
  );
}
