/**
 * Whether the review is open, kept in step with the browser's history: opening
 * adds an entry at the same address, so that Back returns to the result.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const onReview = () => window.history.state?.review === true;

export function useReviewHistory() {
  const [reviewing, setReviewing] = useState(false);
  /** Going back has been asked for and not yet happened. */
  const leaving = useRef(false);

  useEffect(() => {
    const onPop = () => {
      leaving.current = false;
      setReviewing(onReview());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback(() => {
    if (!onReview()) window.history.pushState({ review: true }, '');
    setReviewing(true);
  }, []);

  // Twice in a row must not go back past the result.
  const close = useCallback(() => {
    if (!onReview()) setReviewing(false);
    else if (!leaving.current) {
      leaving.current = true;
      window.history.back();
    }
  }, []);

  return { reviewing, open, close };
}
