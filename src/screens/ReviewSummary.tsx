import type { CSSProperties, Ref } from 'react';
import type { Review } from '../rules';

/** How many of the scored discards were the best that could be made. */
function tally({ entries }: Review): string | null {
  const scored = entries.filter((entry) => entry.efficiency !== null);
  const best = scored.filter((entry) => entry.grade === 'best').length;
  return scored.length > 0 ? `${best} of ${scored.length} best` : null;
}

/** The review in brief, on the result. */
export function ReviewSummary({
  review,
  order,
  button,
  onReview,
}: {
  review: Review;
  /** Its place in the order the result appears. */
  order: number;
  button: Ref<HTMLButtonElement>;
  onReview: () => void;
}) {
  const { efficiency, entries, missedTurns } = review;
  const rest = tally(review);
  // Won before discarding.
  if (entries.length === 0) return null;
  return (
    <section
      className="review-summary"
      aria-label="Your discards"
      style={{ '--order': order } as CSSProperties}
    >
          {efficiency !== null && (
            <p className="efficiency">
              {efficiency}% efficient
            </p>
          )}
          {missedTurns.length > 0 && (
            <p className="review-summary__missed">
              Missed {missedTurns.length > 1 ? 'wins' : 'win'}, turn {missedTurns.join(', ')}
            </p>
          )}
          {rest && <p className="review-summary__rest">{rest}</p>}
          <button ref={button} type="button" className="button" onClick={onReview}>
            Review
          </button>
    </section>
  );
}
