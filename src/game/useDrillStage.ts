/**
 * Where a drill is: on its guide or in a round. A round is an entry of its own in the
 * browser's history, at the guide's address, so that Back returns to the guide. A round
 * that is over or gone is never returned to.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const onRound = () => window.history.state?.round === true;

export function useDrillStage() {
  /** 'done' is the guide after a finished round. */
  const [stage, setStage] = useState<'before' | 'round' | 'done'>('before');
  const finished = useRef(false);
  /** Going back has been asked for and not yet happened. */
  const leaving = useRef(false);

  // Twice in a row must not go back past the guide.
  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  }, []);

  useEffect(() => {
    // A round's entry reached by a reload or by Forward has no round: back to the guide.
    const onPop = () => {
      leaving.current = false;
      if (onRound()) leave();
      else setStage((now) => (now !== 'round' ? now : finished.current ? 'done' : 'before'));
    };
    window.addEventListener('popstate', onPop);
    if (onRound()) leave();
    return () => window.removeEventListener('popstate', onPop);
  }, [leave]);

  const start = useCallback(() => {
    if (leaving.current) return;
    finished.current = false;
    // The guide shows its top on return, not where it was scrolled to.
    window.history.scrollRestoration = 'manual';
    window.history.pushState({ ...window.history.state, round: true }, '');
    setStage('round');
  }, []);

  const finish = useCallback(() => {
    finished.current = true;
    leave();
  }, [leave]);

  /** Another set has been chosen. */
  const reset = useCallback(() => setStage('before'), []);

  return { stage, start, finish, leave, reset };
}
