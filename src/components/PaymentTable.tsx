import type { Opponent, PaidWin } from '../rules';

const NAMES: Readonly<Record<Opponent, string>> = { left: 'Left', across: 'Across', right: 'Right' };
/** The order they are read in. */
const PLACES: readonly Opponent[] = ['across', 'left', 'right'];

const points = (amount: number) => amount.toLocaleString('en');

/**
 * The table seen from your seat after you win: what your hand is worth and, once
 * `paid`, what each player pays and you get. `usePay` moves the points.
 */
export function PaymentTable({ win, paid }: { win: PaidWin; paid: boolean }) {
  return (
    <div className="pay-table">
      {PLACES.map((place) => (
        <div key={place} className={`pay-table__seat pay-table__seat--${place}`} role="group" aria-label={NAMES[place]}>
          <span>
            {NAMES[place]}
            {place === win.discarder && ' discards'}
          </span>
          <span className="pay-table__amount">
            {paid &&
              (win.paid[place] > 0 ? (
                <span data-pays={points(win.paid[place])}>−{points(win.paid[place])}</span>
              ) : (
                '0'
              ))}
          </span>
        </div>
      ))}
      <div className="pay-table__seat pay-table__seat--you" role="group" aria-label="You">
        <span>You win</span>
        <span>Worth {points(win.worth)}</span>
        <span className="pay-table__amount">{paid && <strong data-gets>+{points(win.total)}</strong>}</span>
      </div>
    </div>
  );
}
