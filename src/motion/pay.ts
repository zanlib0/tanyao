/**
 * Moves points across a table: each `[data-pays]` amount sends a copy of itself, its
 * `::after`, to the `[data-gets]` amount, which appears as they land.
 */
import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import { motionTokens, reducedMotion } from './travel';

/** Call the returned function just before the amounts appear. */
export function usePay(rootRef: RefObject<HTMLElement | null>) {
  const paying = useRef(false);

  useLayoutEffect(() => {
    if (!paying.current) return;
    paying.current = false;
    const winner = rootRef.current?.querySelector('[data-gets]');
    if (!winner || reducedMotion()) return;
    const { beat, event, shift, settle } = motionTokens();
    const to = winner.getBoundingClientRect();

    for (const payer of rootRef.current!.querySelectorAll('[data-pays]')) {
      const from = payer.getBoundingClientRect();
      const dx = to.x + to.width / 2 - (from.x + from.width / 2);
      const dy = to.y + to.height / 2 - (from.y + from.height / 2);
      payer.animate(
        [
          { opacity: 1, transform: 'translate(0, 0)' },
          { opacity: 1, transform: `translate(${dx}px, ${dy}px)` },
        ],
        // Held where it starts for a moment, so that who pays is seen first.
        { duration: event, delay: 2 * beat, fill: 'backwards', easing: settle, pseudoElement: '::after' },
      );
    }
    winner.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: shift,
      delay: 2 * beat + event,
      fill: 'backwards',
    });
  });

  return useCallback(() => {
    paying.current = true;
  }, []);
}
