import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { explainPayment, windName, type FuLine, type Score, type Wind } from '../rules';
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

interface Answer {
  score: Score;
  seat: Wind;
  /** Who pays for a Ron; null for a self-draw. */
  from: Wind | null;
}

/** Hides the fu, and the points that would give it away, until asked for. */
export function FuAnswer({ score, seat, from }: Answer) {
  const [asked, setAsked] = useState(false);
  if (asked) return <FuWorking score={score} seat={seat} from={from} />;
  return (
    <button type="button" className="button show-fu" onClick={() => setAsked(true)}>
      Show fu
    </button>
  );
}

/**
 * Built up a line at a time: each fu, then how fu and han become points.
 * A press or a key shows it all at once.
 */
function FuWorking({ score, seat, from }: Answer) {
  const [shown, setShown] = useState(false);
  const region = useRef<HTMLElement>(null);
  // The button that had focus is gone, so what it asked for takes it.
  useEffect(() => region.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const show = () => setShown(true);
    const events = ['pointerdown', 'keydown', 'wheel'];
    events.forEach((event) => window.addEventListener(event, show));
    return () => events.forEach((event) => window.removeEventListener(event, show));
  }, []);

  const { fu, payment } = score;
  const steps = explainPayment(score, seat);
  const stepStart = fu ? fu.lines.length + 1 : 0;
  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label="Fu and points"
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
        Skip
      </button>
      {fu && (
        <table className="yaku fu" aria-label="Fu">
          <tbody>
            {fu.lines.map((line, index) => (
              <tr key={index} style={at(index)}>
                <th scope="row">
                  {line.reason}
                  {line.tiles && <LineTiles tiles={line.tiles} />}
                </th>
                <td>{line.fu} fu</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={at(fu.lines.length)}>
              <th scope="row">
                {fu.total === fu.sum ? 'Total' : `${fu.sum}, rounded up`}
              </th>
              <td>{fu.total} fu</td>
            </tr>
          </tfoot>
        </table>
      )}
      <ol className="working__steps" aria-label="From fu and han to points">
        {steps.map((step, index) => (
          <li key={step} style={at(stepStart + index)}>
            {step}
          </li>
        ))}
      </ol>
      <div className="points-paid" style={at(stepStart + steps.length)} onAnimationEnd={() => setShown(true)}>
        {from ? (
          <>
            <strong>{payment.total}</strong>
            <span>from {windName(from)}</span>
          </>
        ) : payment.fromEast === undefined ? (
          <>
            <strong>{payment.each}</strong>
            <span>each, {payment.total} total</span>
          </>
        ) : (
          <>
            <div className="points-paid__split">
              <p>
                <strong>{payment.fromEast}</strong> <span>East</span>
              </p>
              <p>
                <strong>{payment.each}</strong> <span>others each</span>
              </p>
            </div>
            <span>{payment.total} total</span>
          </>
        )}
      </div>
    </section>
  );
}
