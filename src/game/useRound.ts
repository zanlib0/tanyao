/** One round in React state. All play goes through `dispatch`. */
import { useCallback, useRef, useState } from 'react';
import {
  act,
  startRound,
  type Action,
  type Deal,
  type LevelConfig,
  type RefusalReason,
  type RoundState,
} from '../rules';

export interface Notice {
  readonly text: string;
  readonly reason: RefusalReason;
  /** Changes with every refusal, so the same words twice still register. */
  readonly id: number;
}

/**
 * The next draw is taken as soon as there is one to take. A draw is never a
 * decision, so a button or a timed pause would only slow the player, and input
 * never has to wait. The pause the eye needs is in the animation alone.
 */
function drawIfDue(state: RoundState): RoundState {
  if (state.phase !== 'awaiting-draw') return state;
  const result = act(state, { type: 'draw' });
  return result.ok ? result.state : state;
}

/** `onMove` runs just before an accepted move shows, while the screen still has the old one. */
export function useRound(
  level: LevelConfig,
  deal: Deal,
  onMove: (before: RoundState, after: RoundState) => void,
) {
  const [state, setState] = useState(() => drawIfDue(startRound(level, deal)));
  const [notice, setNotice] = useState<Notice | null>(null);
  // Fast input must build on the newest state, rendered or not.
  const latest = useRef(state);

  const dispatch = useCallback(
    (action: Action) => {
      const result = act(latest.current, action);
      if (!result.ok) {
        const { message: text, reason } = result.refusal;
        setNotice((previous) => ({ text, reason, id: (previous?.id ?? 0) + 1 }));
        return;
      }
      const before = latest.current;
      latest.current = drawIfDue(result.state);
      onMove(before, latest.current);
      setState(latest.current);
      setNotice(null);
    },
    [onMove],
  );

  const dismiss = useCallback(() => setNotice(null), []);

  return { state, notice, dispatch, dismiss };
}
