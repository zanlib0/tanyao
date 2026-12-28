/** One round in React state. All play goes through `dispatch`. */
import { useCallback, useRef, useState } from 'react';
import {
  play,
  recordMove,
  type Action,
  type RefusalReason,
  type RoundState,
} from '../rules';

export interface Notice {
  readonly text: string;
  readonly reason: RefusalReason;
  /** Changes with every refusal, so the same words twice still register. */
  readonly id: number;
}

/** `onMove` runs just before an accepted move shows, while the screen still has the old one. */
export function useRound(
  start: { readonly state: RoundState; readonly moves: string },
  onMove: (before: RoundState, after: RoundState) => void,
) {
  const [round, setRound] = useState(start);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Fast input must build on the newest state, rendered or not.
  const latest = useRef(round);

  const dispatch = useCallback(
    (action: Action) => {
      const { state: before, moves } = latest.current;
      const result = play(before, action);
      if (!result.ok) {
        const { message: text, reason } = result.refusal;
        setNotice((previous) => ({ text, reason, id: (previous?.id ?? 0) + 1 }));
        return;
      }
      const after = result.state;
      latest.current = { state: after, moves: recordMove(moves, before, action, after) };
      onMove(before, after);
      setRound(latest.current);
      setNotice(null);
    },
    [onMove],
  );

  const dismiss = useCallback(() => setNotice(null), []);

  return { ...round, notice, dispatch, dismiss };
}
