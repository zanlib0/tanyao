import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { explainPayment, type FuLine, type Score, type Wind } from '../rules';
import { Tile } from '../tiles/Tile';

/** A line's place in the order things appear. */
const at = (order: number) => ({ '--order': order }) as CSSProperties;

/** The tiles a line is about. Decoration: the words beside them say which. */
function LineTiles({ tiles }: { tiles: NonNullable<FuLine['tiles']> }) {
  // Four alike are a Kan, shown as it lies on the table.
  const kan = tiles.length === 4;
  return (
    <span className="fu__tiles" aria-hidden="true" inert>
      {tiles.map((kind, index) => {
        const down = kan && (index === 1 || index === 2);
        return (
          <Tile key={index} kind={down ? undefined : kind} faceDown={down} tabIndex={-1} />
        );
      })}
    </span>
  );
}

/**
 * The scoring of level 5, built up a line at a time: the yaku, then each fu,
 * then how the two become points. A press or a key shows it all at once.
 */
export function FuWorking({
  score,
  seat,
  rows,
  note,
  after,
}: {
  score: Score;
  seat: Wind;
  /** The yaku and dora, as in the other levels. */
  rows: readonly { name: string; value: string }[];
  /** Said last, once the points are known. */
  note: string;
  /** Shown along with the note, so as to add no step to the build-up. */
  after: (order: number) => ReactNode;
}): ReactNode {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = () => setShown(true);
    const events = ['pointerdown', 'keydown', 'wheel'];
    events.forEach((event) => window.addEventListener(event, show));
    return () => events.forEach((event) => window.removeEventListener(event, show));
  }, []);

  const { fu, payment } = score;
  const steps = explainPayment(score, seat);
  const fuStart = rows.length + 1;
  const stepStart = fuStart + (fu ? fu.lines.length + 1 : 0);
  const paidAt = stepStart + steps.length;
  return (
    <div
      className={shown ? 'working working--shown' : 'working'}
      // The page follows the build-up, so that no line appears below the screen.
      onAnimationStart={(event) => {
        if (!shown) {
          (event.target as Element).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }}
    >
      {/* Keeps its room when done with, so nothing moves under a finger. */}
      <button type="button" className="button button--quiet working__skip" onClick={() => setShown(true)}>
        Show it all
      </button>
      <div className="working__tables">
        <table className="yaku" aria-label="Yaku">
          <caption>
            {score.yakuman > 0
              ? 'Yaku'
              : `Han, from yaku${score.dora + score.uradora > 0 ? ' and dora' : ''}`}
          </caption>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.name} style={at(index)}>
                <th scope="row">{row.name}</th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
          {score.yakuman === 0 && (
            <tfoot>
              <tr style={at(rows.length)}>
                <th scope="row">Total</th>
                <td>{score.han} han</td>
              </tr>
            </tfoot>
          )}
        </table>
        {fu && (
          <table className="yaku fu" aria-label="Fu">
            <caption>Fu, from the shape of the hand</caption>
            <tbody>
              {fu.lines.map((line, index) => (
                <tr key={index} style={at(fuStart + index)}>
                  <th scope="row">
                    {line.reason}
                    {line.tiles && <LineTiles tiles={line.tiles} />}
                  </th>
                  <td>{line.fu} fu</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={at(fuStart + fu.lines.length)}>
                <th scope="row">
                  {fu.total === fu.sum ? 'Total' : `${fu.sum} fu, rounded up to the next 10`}
                </th>
                <td>{fu.total} fu</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
      <ol className="working__steps" aria-label="From fu and han to points">
        {steps.map((step, index) => (
          <li key={step} style={at(stepStart + index)}>
            {step}
          </li>
        ))}
      </ol>
      <div className="points-paid" style={at(paidAt)} onAnimationEnd={() => setShown(true)}>
        {payment.fromEast === undefined ? (
          <>
            <strong>{payment.each}</strong>
            <span>points from each opponent, {payment.total} in total</span>
          </>
        ) : (
          <>
            <div className="points-paid__split">
              <p>
                <strong>{payment.fromEast}</strong> <span>from East</span>
              </p>
              <p>
                <strong>{payment.each}</strong> <span>from each of the other two</span>
              </p>
            </div>
            <span>{payment.total} points in total</span>
          </>
        )}
      </div>
      <p className="note" style={at(paidAt + 1)}>
        {note}
      </p>
      {after(paidAt + 1)}
    </div>
  );
}
