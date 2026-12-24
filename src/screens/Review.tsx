import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Roving } from '../components/Roving';
import {
  sortTiles,
  tileName,
  type Outcome,
  type Review as ReviewModel,
  type ReviewEntry,
  type TileKind,
} from '../rules';
import { Tile } from '../tiles/Tile';

/** The most useful tiles to a line. */
const LINE = 9;

const usefulTiles = (count: number) => `${count} useful ${count === 1 ? 'tile' : 'tiles'}`;

const fromReady = (distance: number) => (distance === 0 ? 'Ready' : `${distance} from ready`);

const UNSCORED = {
  forced: 'After Riichi',
  last: 'Last discard',
  'no-choice': 'No useful tiles left',
} as const;

/** The kind discarded, or made into a Kan. */
const movedKind = ({ move }: ReviewEntry): TileKind =>
  move.type === 'discard' ? move.tile.kind : move.kind;

/** A row's words: what happened, what would have been better, and both as one name. */
function describe(entry: ReviewEntry) {
  const { grade, turn, move } = entry;
  const tile = tileName(movedKind(entry));
  const riichi = move.type === 'discard' && move.riichi ? ' for Riichi' : '';
  const named = `Turn ${turn}, ${move.type === 'kan' ? `Kan of ${tile}` : `${tile}${riichi}`}`;
  const best = entry.best[0];
  const instead = best ? `best is ${tileName(best.tile)}` : '';

  switch (grade) {
    case 'best': {
      const what = usefulTiles(entry.after!.count);
      return { what, outcome: 'Best', name: `${named}, ${what}, best` };
    }
    case 'slower': {
      const what = usefulTiles(entry.after!.count);
      return { what, instead: best, count: best!.count, name: `${named}, ${what}, ${instead} with ${best!.count}` };
    }
    case 'step-back':
    case 'dead-end': {
      const what = grade === 'step-back' ? 'Step back' : 'No useful tiles left';
      return { what, instead: best, name: `${named}, ${what.toLowerCase()}, ${instead}` };
    }
    case 'missed-win':
      return { what: 'Missed win', name: `${named}, missed win` };
    default: {
      const what = UNSCORED[grade];
      return { what, name: `${named}, ${what === 'After Riichi' ? 'after Riichi' : what.toLowerCase()}` };
    }
  }
}

/** A discard and what it left to draw. */
function Side({
  title,
  outcome,
  showNames,
}: {
  title: string;
  outcome: Outcome;
  showNames: boolean;
}) {
  // Shared out evenly between the lines, so that none is left on its own.
  const columns = Math.ceil(outcome.useful.length / Math.ceil(outcome.useful.length / LINE));
  return (
    <section className="side" aria-label={title} style={{ '--columns': columns } as CSSProperties}>
      <p className="side__head">
        <Tile kind={outcome.tile} showName={showNames} />
        <strong>{title}</strong>
        <span>
          {fromReady(outcome.distance)} · {usefulTiles(outcome.count)}
        </span>
      </p>
      <Roving className="useful" label="Useful tiles, with how many are unseen" count={outcome.useful.length}>
        {(tabIndex) =>
          outcome.useful.map(({ kind, unseen }, index) => (
            <span className={unseen ? 'useful__tile' : 'useful__tile useful__tile--gone'} key={kind}>
              <Tile kind={kind} showName={showNames} tabIndex={tabIndex(index)} />
              <span>
                ×{unseen}
                <span className="visually-hidden"> unseen</span>
              </span>
            </span>
          ))
        }
      </Roving>
    </section>
  );
}

/** The hand as it was held, sorted, with the drawn tile apart. */
function Held({ entry, showNames }: { entry: ReviewEntry; showNames: boolean }) {
  const hand = sortTiles(entry.hand);
  return (
    <Roving
      className="held"
      label="Your hand then"
      count={hand.length + 1 + entry.kans.length * 4}
    >
      {(tabIndex) => (
        <>
          <span className="held__tiles">
            {hand.map((tile, index) => (
              <Tile key={tile.id} kind={tile.kind} showName={showNames} tabIndex={tabIndex(index)} />
            ))}
            <span className="held__drawn">
              <Tile kind={entry.drawn.kind} drawn showName={showNames} tabIndex={tabIndex(hand.length)} />
            </span>
          </span>
          {entry.kans.length > 0 && (
            <span className="held__kans">
              <Kans
                kans={entry.kans}
                showNames={showNames}
                tabIndex={(index) => tabIndex(hand.length + 1 + index)}
              />
            </span>
          )}
        </>
      )}
    </Roving>
  );
}

function Detail({ entry, showNames }: { entry: ReviewEntry; showNames: boolean }) {
  const { grade, after, best, win } = entry;
  if (win) {
    return (
      <>
        <p className="row__label">Your complete hand</p>
        <GroupedHand win={win} label="Your complete hand" showNames={showNames} still />
      </>
    );
  }
  const better = grade === 'slower' || grade === 'step-back' || grade === 'dead-end';
  const others = (better ? best.slice(1) : grade === 'best' ? best : []).filter(
    (outcome) => outcome.tile !== after!.tile,
  );
  return (
    <>
      <Held entry={entry} showNames={showNames} />
      <div className="sides">
        <Side title="Yours" outcome={after!} showNames={showNames} />
        {better && <Side title="Best" outcome={best[0]!} showNames={showNames} />}
      </div>
      {others.length > 0 && (
        <p className="also">
          <span>{better ? 'Also best' : 'Just as good'}</span>
          {others.map((outcome) => (
            <Tile key={outcome.tile} kind={outcome.tile} showName={showNames} />
          ))}
        </p>
      )}
    </>
  );
}

function Row({
  entry,
  open,
  showNames,
  onToggle,
}: {
  entry: ReviewEntry;
  open: boolean;
  showNames: boolean;
  onToggle: () => void;
}) {
  const { what, outcome, instead, count, name } = describe(entry);
  const { move, turn } = entry;
  return (
    <li className={`row row--${entry.grade} row--${move.type}`}>
      <button
        type="button"
        className="row__button"
        aria-label={name}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="row__turn">Turn {turn}</span>
        <span className="row__moved">
          {move.type === 'kan' && <span>Kan of</span>}
          <Tile kind={movedKind(entry)} sideways={move.type === 'discard' && move.riichi} picture />
        </span>
        <span className="row__what">{what}</span>
        <span className="row__outcome">
          {outcome}
          {instead && (
            <>
              best <Tile kind={instead.tile} picture />
              {count !== undefined && `, ${count}`}
            </>
          )}
        </span>
        <span className="row__chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="row__detail">
          <Detail entry={entry} showNames={showNames} />
        </div>
      )}
    </li>
  );
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Discard by discard, what could have been done better. A screen of its own,
 * laid over the result so that nothing there is disturbed.
 */
export function Review({
  review,
  showNames,
  onBack,
  onGuide,
}: {
  review: ReviewModel;
  showNames: boolean;
  onBack: () => void;
  onGuide: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  /** Where the rows stood before one was opened or closed. */
  const before = useRef<{ tops: number[]; at: number } | null>(null);

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    heading.current!.focus({ preventScroll: true });
  }, []);

  const rows = () => [...list.current!.children] as HTMLElement[];

  const toggle = (at: number) => {
    before.current = { tops: rows().map((row) => row.getBoundingClientRect().top), at };
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(at)) next.add(at);
      return next;
    });
  };

  // The rows below slide to make room, or to close it up.
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from) return;
    const all = rows();
    const still = reducedMotion();
    if (!still) {
      all.slice(from.at + 1).forEach((row, index) => {
        const by = from.tops[from.at + 1 + index]! - row.getBoundingClientRect().top;
        if (!by) return;
        row.animate([{ transform: `translateY(${by}px)` }, { transform: 'translateY(0)' }], {
          duration: 200,
          easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)',
        });
      });
    }
    if (open.has(from.at)) {
      all[from.at]!.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    }
  }, [open]);

  const { efficiency, entries, riichiMissed } = review;
  return (
    <dialog
      ref={dialog}
      className="review"
      aria-labelledby="review-title"
      onCancel={(event) => {
        event.preventDefault();
        onBack();
      }}
      // Some browsers close a dialog on a second Escape whatever is asked.
      onClose={onBack}
    >
      <div className="review__inner">
        <header className="review__head">
          <button type="button" className="button button--quiet" onClick={onBack}>
            Back to result
          </button>
          <h2 id="review-title" ref={heading} tabIndex={-1}>
            Your discards
          </h2>
          <button type="button" className="button button--quiet" onClick={onGuide}>
            Guide
          </button>
        </header>

        <div className="review__top">
          {efficiency !== null && (
            <>
              <p className="efficiency">
                <strong>{efficiency}%</strong> <span>hand efficiency</span>
              </p>
              <p className="review__means">
                How many useful tiles your discards kept open. It ignores the value of your hand.
              </p>
            </>
          )}
          {riichiMissed !== null && (
            <p className="review__riichi">
              You were ready on turn {riichiMissed} and could have declared Riichi, which adds at
              least 1 han to most winning hands.
            </p>
          )}
        </div>

        <ol ref={list} className="review__rows">
          {entries.map((entry, at) => (
            <Row
              // The list never changes, and a turn can hold two Kans.
              key={at}
              entry={entry}
              open={open.has(at)}
              showNames={showNames}
              onToggle={() => toggle(at)}
            />
          ))}
        </ol>
      </div>
    </dialog>
  );
}
