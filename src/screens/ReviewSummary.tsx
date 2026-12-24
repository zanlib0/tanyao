import type { CSSProperties, Ref } from 'react';
import type { Review } from '../rules';

/** `3`, `3 and 5`, `3, 5 and 9`. */
const listed = (turns: readonly number[]) =>
  turns.length > 1 ? `${turns.slice(0, -1).join(', ')} and ${turns.at(-1)}` : `${turns[0]}`;

/** How many of the scored discards were the best that could be made. */
function tally({ entries, missedTurns }: Review): string | null {
  const scored = entries.filter((entry) => entry.efficiency !== null);
  const best = scored.filter((entry) => entry.grade === 'best').length;
  const all = scored.length;
  const other = missedTurns.length > 0 ? 'other ' : '';
  if (all === 0) return null;
  if (all === 1) return `Your ${other}discard was ${best ? '' : 'not '}the most efficient.`;
  if (best === all) {
    return `${all === 2 ? 'Both' : `All ${all}`} of your ${other}discards were the most efficient.`;
  }
  const some = best === 0 ? 'None' : best;
  return `${some} of your ${all} ${other}discards ${best === 1 ? 'was' : 'were'} the most efficient.`;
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
  return (
    <section
      className="review-summary"
      aria-label="Your discards"
      style={{ '--order': order } as CSSProperties}
    >
      {entries.length === 0 ? (
        <p className="review-summary__rest">
          You won before discarding, so there was nothing to review.
        </p>
      ) : (
        <>
          {efficiency !== null && (
            <p className="efficiency">
              <strong>{efficiency}%</strong> <span>hand efficiency</span>
            </p>
          )}
          {missedTurns.length > 0 && (
            <p className="review-summary__missed">
              You missed a win on {missedTurns.length > 1 ? 'turns' : 'turn'} {listed(missedTurns)}.
            </p>
          )}
          {rest && <p className="review-summary__rest">{rest}</p>}
          <button ref={button} type="button" className="button" onClick={onReview}>
            Review your discards
          </button>
        </>
      )}
    </section>
  );
}
