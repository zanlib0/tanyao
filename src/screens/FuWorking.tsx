import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { reducedMotion } from '../motion/travel';
import { explainShare, type Fu, type FuLine, type Score, type Wind } from '../rules';
import { Tile } from '../tiles/Tile';
import { PointsPaid } from './PointsPaid';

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

/** Each fu with its reason and tiles, then the total, a line at a time where the lines are built up. */
export function FuTable({ fu }: { fu: Fu }) {
  return (
    <table className="yaku fu" aria-label="Fu">
      <tbody>
        {fu.lines.map((line, index) => (
          <tr key={index} style={at(1 + index)}>
            <th scope="row">
              {line.reason}
              {line.tiles && <LineTiles tiles={line.tiles} />}
            </th>
            <td>{line.fu} fu</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr style={at(1 + fu.lines.length)}>
          <th scope="row">{fu.total === fu.sum ? 'Total' : `${fu.sum}, rounded up`}</th>
          <td>{fu.total} fu</td>
        </tr>
      </tfoot>
    </table>
  );
}

/**
 * Scrolls the page down until `line` shows, but never so far that the points,
 * which lead the working, leave the top of the screen.
 */
function follow(region: HTMLElement, line: Element) {
  const points = region.querySelector<HTMLElement>('.points-paid')!;
  // By its place in the region, as it may still be rising into it.
  const pointsTop = region.getBoundingClientRect().top + points.offsetTop - region.offsetTop;
  const room = pointsTop - parseFloat(getComputedStyle(points).scrollMarginTop);
  const lineEnd = line.getBoundingClientRect().bottom + parseFloat(getComputedStyle(line).scrollMarginBottom);
  const by = Math.min(room, lineEnd - window.innerHeight);
  if (by > 0) window.scrollTo({ top: window.scrollY + by, behavior: reducedMotion() ? 'auto' : 'smooth' });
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
 * One share and who pays how many, then how that came about, built up a line at
 * a time: each fu, then how fu and han become a share, then the payments.
 * A press or a key shows it all at once.
 */
function FuWorking({ score, seat, from }: Answer) {
  const [shown, setShown] = useState(false);
  const region = useRef<HTMLElement>(null);
  // The button that had focus is gone, so what it asked for takes it.
  useEffect(() => {
    region.current!.focus({ preventScroll: true });
    follow(region.current!, region.current!.querySelector('.points-paid')!);
  }, []);
  useEffect(() => {
    const show = () => setShown(true);
    const events = ['pointerdown', 'keydown', 'wheel'];
    events.forEach((event) => window.addEventListener(event, show));
    return () => events.forEach((event) => window.removeEventListener(event, show));
  }, []);

  const { fu } = score;
  const steps = explainShare(score, seat);
  // The points come first, and the total of the fu after its lines.
  const stepStart = fu ? fu.lines.length + 2 : 1;
  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label="Fu and points"
      className={shown ? 'working working--shown' : 'working'}
      // The page follows the build-up, as far as the points stay in view.
      onAnimationStart={(event) => {
        if (!shown) follow(event.currentTarget, event.target as Element);
      }}
    >
      {/* Keeps its room when done with, so nothing moves under a finger. */}
      <button type="button" className="button button--quiet working__skip" onClick={() => setShown(true)}>
        Skip
      </button>
      <PointsPaid score={score} from={from} style={at(0)} />
      {fu && <FuTable fu={fu} />}
      <ol className="working__steps" aria-label="From fu and han to points">
        {steps.map((step, index) => (
          <li
            key={step}
            style={at(stepStart + index)}
            onAnimationEnd={index === steps.length - 1 ? () => setShown(true) : undefined}
          >
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}
