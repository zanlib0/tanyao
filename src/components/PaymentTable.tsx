import type { RefObject } from 'react';
import { usePay } from '../motion/pay';
import type { Opponent, PaidWin } from '../rules';
import { SEAT_NAMES } from './Wall';

const NAMES: Readonly<Record<Opponent, string>> = { left: 'Left', across: 'Across', right: 'Right' };
/** The order they are read in. */
const PLACES: readonly Opponent[] = ['across', 'left', 'right'];

const points = (amount: number) => amount.toLocaleString('en');

/** What a player pays, on its way to the winner once `usePay` is told. */
const Pays = ({ amount }: { amount: number }) => <span data-pays={points(amount)}>−{points(amount)}</span>;

/**
 * The table seen from your seat after you win: one share, or what your hand is
 * worth, and once `paid`, what each player pays and you get, with any counters
 * apart. `usePay` moves the points.
 */
export function PaymentTable({ win, paid }: { win: PaidWin; paid: boolean }) {
  const { seats, counters, share } = win;
  return (
    <div className="pay-table">
      {PLACES.map((place) => {
        const name = seats ? SEAT_NAMES[seats[place]] : NAMES[place];
        return (
          <div key={place} className={`pay-table__seat pay-table__seat--${place}`} role="group" aria-label={name}>
            <span>
              {name}
              {place === win.discarder && ' discards'}
            </span>
            {share && (
              <span className="pay-table__amount">
                {paid && share.from[place] > 0 && `${share.from[place]} ${share.from[place] > 1 ? 'shares' : 'share'}`}
              </span>
            )}
            <span className="pay-table__amount">
              {paid && (win.paid[place] > 0 ? <Pays amount={win.paid[place]} /> : '0')}
              {paid && counters && counters.paid[place] > 0 && (
                <>
                  {' '}
                  <Pays amount={counters.paid[place]} />
                </>
              )}
            </span>
          </div>
        );
      })}
      <div className="pay-table__seat pay-table__seat--you" role="group" aria-label="You">
        {seats ? (
          <span>
            You win as {SEAT_NAMES[seats.you]}, worth {points(win.worth!)}
          </span>
        ) : (
          <>
            <span>You win</span>
            <span>{share ? `Share: ${points(share.points)}` : `Worth ${points(win.worth!)}`}</span>
          </>
        )}
        <span className="pay-table__amount">
          {paid && (
            <strong data-gets>
              +{points(win.total)}
              {counters && ` +${points(counters.total)} for counters`}
            </strong>
          )}
        </span>
      </div>
    </div>
  );
}

/** The button under a `PaymentTable` in `root`: pays the win, or takes it back to before anyone paid. */
export function PayStep({
  root,
  paid,
  onPaid,
}: {
  root: RefObject<HTMLElement | null>;
  paid: boolean;
  onPaid: (paid: boolean) => void;
}) {
  const pay = usePay(root);
  return (
    <button
      type="button"
      className="button pay-diagram__step"
      onClick={() => {
        if (!paid) pay();
        onPaid(!paid);
      }}
    >
      {paid ? 'Replay' : 'Next'}
    </button>
  );
}
