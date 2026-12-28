import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { Call } from '../components/Call';
import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Piece } from '../components/Piece';
import { DoraPair } from '../components/DoraPair';
import { Roving } from '../components/Roving';
import { useReviewHistory } from '../game/useReviewHistory';
import {
  doraFromIndicator,
  opponentName,
  revealedIndicators,
  revealedUradora,
  reviewRound,
  type RoundState,
  type Tile as TileModel,
  type Win,
  type Wind,
} from '../rules';
import { FuAnswer } from './FuWorking';
import { Review } from './Review';
import { ReviewSummary } from './ReviewSummary';

function Indicators({
  label,
  tiles,
  hidden,
}: {
  label: string;
  tiles: readonly TileModel[];
  /** Turned over only now. */
  hidden?: boolean;
}) {
  return (
    <div
      className={hidden ? 'indicators__item indicators__item--turned' : 'indicators__item'}
      role="group"
      aria-label={`${label} indicators`}
    >
      <span>{label}</span>
      <span className="indicators__list">
      {tiles.map((tile) => (
        <DoraPair key={tile.id} dora={doraFromIndicator(tile.kind)}>
          <Piece tile={tile} />
        </DoraPair>
      ))}
      </span>
    </div>
  );
}

function Scoring({
  win,
  seat,
  uradora,
}: {
  win: Win;
  seat: Wind;
  uradora: boolean;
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
  /** No yaku but from the self-draw: at a real table, no discard could have won it. */
  const noRon = !win.from && !score.yakuWithoutSelfDraw;
  const onlyConcealed = score.yaku.length === 1 && score.yaku[0]!.id === 'menzen-tsumo';
  // Only a level with fu works out base points, and there the points are the player's to work out.
  const withFu = score.base !== undefined;
  return (
    <>
      {/* What the hand is worth, then who pays it. */}
      {!withFu && (
        <div className="points-paid">
          <p>
            <strong>{score.payment.total.toLocaleString('en')}</strong> points
          </p>
          <p>
            {win.from
              ? 'By Ron: the discarder pays it all'
              : `By Tsumo: the other three pay ${score.payment.each.toLocaleString('en')} each`}
          </p>
        </div>
      )}
      <table className="yaku" aria-label="Yaku">
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.name} style={{ '--order': index } as CSSProperties}>
              <th scope="row">{row.name}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
        {/* With fu, han play no part in a yakuman. */}
        {!(withFu && score.yakuman > 0) && (
          <tfoot>
            <tr style={{ '--order': rows.length } as CSSProperties}>
              <th scope="row">Total</th>
              <td>{score.han} han</td>
            </tr>
          </tfoot>
        )}
      </table>
      {noRon && (
        <p className="note">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 2.5 18.5 17h-17ZM10 8v4M10 14.5v.01" />
          </svg>
          <span>
            No Ron on this hand:{' '}
            {onlyConcealed ? 'its only yaku is Fully Concealed Hand.' : 'its yaku all need a self-draw.'}
          </span>
        </p>
      )}
      {withFu && <FuAnswer score={score} seat={seat} from={win.from} />}
    </>
  );
}

export function Result({
  state,
  restored,
  onAgain,
  onGuide,
}: {
  state: RoundState;
  /** The hand was already over on arrival: nothing is revealed again. */
  restored: boolean;
  onAgain: () => void;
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
  const { reviewing, open, close } = useReviewHistory(restored);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const reviewed = useRef(false);
  // Back from the review, to where it was opened from and nowhere else.
  useLayoutEffect(() => {
    if (!reviewing && reviewed.current) reviewButton.current?.focus({ preventScroll: true });
    reviewed.current = reviewing;
  }, [reviewing]);

  const { win } = state;
  const fromName = (seat: Wind) => opponentName(state.level, state.deal.seat, seat).from;
  const dora = revealedIndicators(state);
  const uradora = revealedUradora(state);
  return (
    <div className={restored ? 'result result--restored' : 'result'}>
      <div className="result__head">
        <h2 ref={heading} tabIndex={-1} className="result__title">
          {!win ? 'Out of draws' : win.from ? `Ron from ${fromName(win.from)}` : 'Complete'}
        </h2>
        {win && !restored && <Call word={win.from ? 'Ron' : 'Tsumo'} />}
      </div>
      {win ? (
        <GroupedHand win={win} label="Winning hand" />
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
                  <Piece key={tile.id} tile={tile} tabIndex={tabIndex(index)} />
                ))}
              </div>
              <Kans
                kans={state.kans}
                tabIndex={(index) => tabIndex(state.hand.length + index)}
              />
            </>
          )}
        </Roving>
      )}
      {dora.length > 0 && (
        <div className="indicators">
          <Indicators label="Dora" tiles={dora} />
          {uradora.length > 0 && (
            <Indicators label="Uradora" tiles={uradora} hidden />
          )}
        </div>
      )}
      {win && <Scoring win={win} seat={state.deal.seat} uradora={uradora.length > 0} />}
      <ReviewSummary review={review} button={reviewButton} onReview={open} />
      <div className="actions">
        <button type="button" className="button button--primary" onClick={onAgain}>
          Play again
        </button>
      </div>
      {reviewing && (
        <Review review={review} fromName={fromName} onBack={close} onGuide={onGuide} />
      )}
    </div>
  );
}
