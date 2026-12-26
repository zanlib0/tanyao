/**
 * What is shown about a discard or Kan once it has been made, if it was not the
 * best. The grade is the review's own (`reviewDecision`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { REASON_TEXT, reviewDecision, tileName, type RoundState } from '../rules';

/** How long the mark is held, and how long it takes to leave. */
const HOLD_MS = 2000;
const LEAVE_MS = 200;
/** A flash is over sooner; with reduced motion the still edge stays this long. */
const HIT_MS = 900;
const FLASH_MS = 420;

export type Feedback = { readonly leaving: boolean } & (
  | { readonly type: 'win' }
  /** One tile of each kind that would have been best, and why, when that is clear. */
  | {
      readonly type: 'best';
      readonly ids: readonly number[];
      readonly names: string;
      readonly reason: string | null;
    }
);

export interface Hit {
  /** Changes with every mistake, to start the flash again. */
  readonly id: number;
  /** Begun while the last was still alight, so it does not go dark in between. */
  readonly again: boolean;
}

function judge(state: RoundState, at: number): Feedback | null {
  const entry = reviewDecision(state, at);
  switch (entry?.grade) {
    case 'missed-win':
      return { type: 'win', leaving: false };
    case 'slower':
    case 'dead-end':
    case 'step-back': {
      const { hand, drawn } = state.decisions[at]!;
      const held = [...hand, drawn];
      return {
        type: 'best',
        leaving: false,
        ids: entry.best.map(({ tile }) => held.find(({ kind }) => kind === tile)!.id),
        names: entry.best.map(({ tile }) => tileName(tile)).join(' or '),
        reason: entry.reason && REASON_TEXT[entry.reason],
      };
    }
    default:
      return null;
  }
}

export function useFeedback() {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hit, setHit] = useState<Hit | null>(null);
  const moves = useRef(0);
  const lastHit = useRef({ id: 0, at: -Infinity });
  const timers = useRef(new Set<number>());
  /** Those that end the mark, which the next move replaces. */
  const expiry = useRef<number[]>([]);

  const later = useCallback((run: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
    return timer;
  }, []);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const show = useCallback(
    (next: Feedback, current: boolean) => {
      const at = performance.now();
      const id = lastHit.current.id + 1;
      setHit({ id, again: at - lastHit.current.at < FLASH_MS });
      lastHit.current = { id, at };
      later(() => setHit((now) => (now?.id === id ? null : now)), HIT_MS);
      // Another move came first: the flash still tells, but the tile is old news.
      if (!current) return;
      setFeedback(next);
      expiry.current = [
        later(() => setFeedback((now) => now && { ...now, leaving: true }), HOLD_MS),
        later(() => setFeedback(null), HOLD_MS + LEAVE_MS),
      ];
    },
    [later],
  );

  /** Call with each accepted move. */
  const moved = useCallback(
    (before: RoundState, after: RoundState) => {
      const move = ++moves.current;
      expiry.current.forEach((timer) => window.clearTimeout(timer));
      setFeedback((now) => now && { ...now, leaving: true });
      later(() => setFeedback((now) => (now?.leaving ? null : now)), LEAVE_MS);
      if (after.decisions.length === before.decisions.length) return;
      // Worked out once the move has been painted, so as not to hold it up.
      requestAnimationFrame(() =>
        later(() => {
          const next = judge(after, after.decisions.length - 1);
          if (next) show(next, move === moves.current);
        }, 0),
      );
    },
    [later, show],
  );

  return { feedback, hit, moved };
}
