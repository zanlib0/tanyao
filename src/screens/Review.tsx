import { TopBar } from '../components/TopBar';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Roving } from '../components/Roving';
import {
  REASON_TEXT,
  sortTiles,
  tileName,
  type Outcome,
  type Review as ReviewModel,
  type ReviewEntry,
  type TileKind,
  type Wind,
} from '../rules';
import { Tile } from '../tiles/Tile';

/** The most useful tiles to a line. */
const LINE = 9;

const usefulTiles = (count: number) => `${count} useful ${count === 1 ? 'tile' : 'tiles'}`;

const fromReady = (distance: number) => (distance === 0 ? 'Ready' : `${distance} from ready`);

const UNSCORED = {
  forced: 'after Riichi',
  last: 'last discard',
  'no-choice': 'no useful tiles left',
} as const;

/** The kind discarded, or made into a Kan. */
const movedKind = ({ move }: ReviewEntry): TileKind =>
  move.type === 'discard' ? move.tile.kind : move.kind;

/** A row's words: what went wrong, what would have been better, and all of it as one name. */
function describe(entry: ReviewEntry) {
  const { grade, turn, move } = entry;
  const tile = tileName(movedKind(entry));
  const riichi = move.type === 'discard' && move.riichi ? ' for Riichi' : '';
  const named = `Turn ${turn}, ${move.type === 'kan' ? `Kan of ${tile}` : `${tile}${riichi}`}`;
  const best = entry.best[0];
  const instead = best ? `best is ${tileName(best.tile)}` : '';
  const reason = entry.reason && REASON_TEXT[entry.reason];
  const because = reason ? `, ${reason.toLowerCase()}` : '';

  switch (grade) {
    case 'best': {
      const what = usefulTiles(entry.after!.count);
      return { name: `${named}, ${what}, best` };
    }
    case 'slower': {
      const what = usefulTiles(entry.after!.count);
      return { what: `${entry.after!.count} useful`, instead: best, count: best!.count, reason, name: `${named}, ${what}, ${instead} with ${best!.count}${because}` };
    }
    case 'step-back':
    case 'dead-end': {
      const back = grade === 'step-back';
      return {
        what: back ? 'Step back' : 'Dead end',
        instead: best,
        reason,
        name: `${named}, ${back ? 'step back' : 'dead end'}, ${instead}${because}`,
      };
    }
    case 'missed-win':
      return { what: 'Missed win', name: `${named}, missed win` };
    default: {
      const what = UNSCORED[grade];
      return { name: `${named}, ${what}` };
    }
  }
}

/** A discard and what it left to draw. */
function Side({
  title,
  outcome,
}: {
  title: string;
  outcome: Outcome;
}) {
  // Shared out evenly between the lines, so that none is left on its own.
  const columns = Math.ceil(outcome.useful.length / Math.ceil(outcome.useful.length / LINE));
  return (
    <section className="side" aria-label={title} style={{ '--columns': columns } as CSSProperties}>
      <p className="side__head">
        <Tile kind={outcome.tile} />
        <strong>{title}</strong>
        <span>
          {fromReady(outcome.distance)}, {outcome.count} useful
        </span>
      </p>
      <Roving className="useful" label="Useful tiles, with how many are unseen" count={outcome.useful.length}>
        {(tabIndex) =>
          outcome.useful.map(({ kind, unseen }, index) => (
            <span className={unseen ? 'useful__tile' : 'useful__tile useful__tile--gone'} key={kind}>
              <Tile kind={kind} tabIndex={tabIndex(index)} />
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
function Held({ entry }: { entry: ReviewEntry}) {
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
              <Tile key={tile.id} kind={tile.kind} tabIndex={tabIndex(index)} />
            ))}
            <span className="held__drawn">
              <Tile kind={entry.drawn.kind} drawn tabIndex={tabIndex(hand.length)} />
            </span>
          </span>
          {entry.kans.length > 0 && (
            <span className="held__kans">
              <Kans
                kans={entry.kans}
                tabIndex={(index) => tabIndex(hand.length + 1 + index)}
              />
            </span>
          )}
        </>
      )}
    </Roving>
  );
}

/** Says who discarded the tile of a missed Ron. */
type FromName = (seat: Wind) => string;

function Detail({ entry, fromName }: { entry: ReviewEntry; fromName: FromName }) {
  const { grade, after, best, win } = entry;
  if (win) {
    return (
      <>
        {win.from && <p>Ron from {fromName(win.from)}</p>}
        <GroupedHand win={win} label="Your complete hand" still />
      </>
    );
  }
  const better = grade === 'slower' || grade === 'step-back' || grade === 'dead-end';
  const others = (better ? best.slice(1) : grade === 'best' ? best : []).filter(
    (outcome) => outcome.tile !== after!.tile,
  );
  return (
    <>
      <Held entry={entry} />
      <Side title="Yours" outcome={after!} />
      {better && <Side title="Best" outcome={best[0]!} />}
      {others.length > 0 && (
        <p className="also">
          <span>Also best</span>
          {others.map((outcome) => (
            <Tile key={outcome.tile} kind={outcome.tile} />
          ))}
        </p>
      )}
    </>
  );
}

function Row({
  entry,
  fromName,
  open,
  onToggle,
}: {
  entry: ReviewEntry;
  fromName: FromName;
  open: boolean;
  onToggle: () => void;
}) {
  const { what, instead, count, reason, name } = describe(entry);
  const { move, turn } = entry;
  return (
    // Nothing went wrong: a chip, so that the rows left are the ones to look at.
    <li
      className={['row', `row--${entry.grade}`, !what && 'row--chip', open && 'row--open']
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className="row__button"
        aria-label={name}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="row__turn">{turn}</span>
        <span className="row__moved">
          {move.type === 'kan' && <span>Kan</span>}
          <Tile kind={movedKind(entry)} sideways={move.type === 'discard' && move.riichi} picture />
        </span>
        {what && <span className="row__what">{what}</span>}
        {instead && (
          <span className="row__outcome">
            best <Tile kind={instead.tile} picture /> {count}
          </span>
        )}
        {reason && <span className="row__reason">{reason}</span>}
      </button>
      {open && (
        <div className="row__detail">
          <Detail entry={entry} fromName={fromName} />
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
  fromName,
  onBack,
  onGuide,
}: {
  review: ReviewModel;
  fromName: FromName;
  onBack: () => void;
  onGuide: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  /** Where the rows stood before one was opened or closed. */
  const before = useRef<{ places: DOMRect[]; at: number } | null>(null);

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    heading.current!.focus({ preventScroll: true });
  }, []);

  const rows = () => [...list.current!.children] as HTMLElement[];

  const toggle = (at: number) => {
    before.current = { places: rows().map((row) => row.getBoundingClientRect()), at };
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
        const was = from.places[from.at + 1 + index]!;
        const is = row.getBoundingClientRect();
        const [x, y] = [was.left - is.left, was.top - is.top];
        if (!x && !y) return;
        row.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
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
      <TopBar
        pinned
        back="Back"
        onBack={onBack}
        title="Discards"
        level="h2"
        titleRef={heading}
        titleId="review-title"
      >
        <button type="button" className="button button--quiet" onClick={onGuide}>
          Guide
        </button>
      </TopBar>
      <div className="review__inner">
        <div className="review__top">
          {efficiency !== null && (
            <p className="efficiency">{efficiency}% efficient</p>
          )}
          {riichiMissed !== null && (
            <p className="review__riichi">
              Riichi was open from turn {riichiMissed}
            </p>
          )}
        </div>

        <ol ref={list} className="review__rows">
          {entries.map((entry, at) => (
            <Row
              // The list never changes, and a turn can hold two Kans.
              key={at}
              entry={entry}
              fromName={fromName}
              open={open.has(at)}
              onToggle={() => toggle(at)}
            />
          ))}
        </ol>
      </div>
    </dialog>
  );
}
