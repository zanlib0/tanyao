import { ShareSteps } from '../components/ShareSteps';
import {
  basePoints,
  dealFuPoints,
  FREE_DOUBLINGS,
  fuShares,
  GUIDE_HAND,
  LIMITS,
  paidFor,
  ronPaymentFor,
  shareCount,
  shareMethod,
  windName,
  withComma,
  type FuPoints as Hand,
  type Paid,
} from '../rules';
import { TypedRound } from './TypedRound';

const GUIDE = {
  share: basePoints(GUIDE_HAND.fu, GUIDE_HAND.han, 0).points,
  tsumo: paidFor({ ...GUIDE_HAND, won: 'self-draw' }),
  east: paidFor({ ...GUIDE_HAND, seat: 'east' })[0]!.points,
  eastShares: fuShares('east', false).fromDiscarder!,
  /** How many shares each owes: by Tsumo not East, and to East. */
  owed: fuShares(GUIDE_HAND.seat, true),
  owedEast: fuShares('east', true).each,
};
const [MANGAN, ...HIGHER] = [...LIMITS].reverse();

/** One method for every payment: the fu doubled into a share, and the shares collected. */
export function PointsGuide() {
  const { fu, han, seat } = GUIDE_HAND;
  const { share, tsumo, east, eastShares, owed, owedEast } = GUIDE;
  const [fromEast, others] = tsumo;
  return (
    <div className="fu-guide">
      <section>
        <h2>
          {fu} fu, {han} han, Ron, not East
        </h2>
        <ShareSteps steps={shareMethod(GUIDE_HAND)} label="Worked example" numbered />
        <p>Every winning hand gets the two free doublings.</p>
      </section>
      <section>
        <h2>The method</h2>
        <p>Fu, doubled (han + {FREE_DOUBLINGS}) times, is one share.</p>
      </section>
      <section>
        <h2>Tsumo</h2>
        <p>
          Each pays their own shares, rounded up on their own: {withComma(owed.each * share)} is {withComma(others!.points)} from
          each of the others, and {withComma(owed.fromEast! * share)} is {withComma(fromEast!.points)} from East.
        </p>
      </section>
      <section>
        <h2>East winning</h2>
        <p>
          Each of the others owes East {shareCount(owedEast)}, {eastShares} in all: {withComma(eastShares * share)}, so{' '}
          {withComma(east)} by {GUIDE_HAND.won === 'ron' ? 'Ron' : 'Tsumo'}.
        </p>
      </section>
      <section>
        <h2>The cap</h2>
        <p>
          A share stops at {withComma(MANGAN!.points)}. That is a {MANGAN!.limit}: by Ron, not East, it pays{' '}
          {withComma(ronPaymentFor(MANGAN!.points, seat).total)}.
        </p>
        <p>
          From {MANGAN!.han} han, fu do not count. Higher limits are fixed shares past it:{' '}
          {HIGHER.map(({ points, han }) => `${withComma(points)} from ${han} han`).join(', ')}.
        </p>
      </section>
    </div>
  );
}

const LABELS: Record<Paid['payer'], string> = {
  discarder: 'Discarder pays',
  each: 'Each pays',
  east: 'East pays',
  others: 'Others each',
};

/** What is paid, with the amounts that were wrong. */
function Correction({ hand, wrong }: { hand: Hand; wrong: readonly string[] }) {
  const paid = paidFor(hand);
  const typed = (index: number) => withComma(Number(wrong[index]));
  if (paid.length === 1) return `${withComma(paid[0]!.points)}, not ${typed(0)}`;
  return paid.map(({ payer, points }, index) => (
    <p key={payer}>
      {payer === 'east' ? 'East ' : 'Others '}
      {withComma(points)}
      {wrong[index] !== String(points) && `, not ${typed(index)}`}
    </p>
  ));
}

/** A round of fu and han, whose payment is typed. */
export function FuPoints({ title, onDone, onLeave }: { title: string; onDone: () => void; onLeave: () => void }) {
  return (
    <TypedRound
      title={title}
      deal={dealFuPoints}
      digits={5}
      answersTo={(hand) => paidFor(hand).map(({ payer, points }) => ({ label: LABELS[payer], value: points }))}
      show={({ fu, han, seat, won }) => (
        // The focus stays in the field, so the next question is read out.
        <div className="points-asked" role="group" aria-label="Hand" aria-live="polite">
          <p className="points-asked__worth">
            {fu} fu, {han} han
          </p>
          <p>
            {windName(seat)}, {won === 'ron' ? 'Ron' : 'self-draw'}
          </p>
        </div>
      )}
      correct={(hand, wrong) => <Correction hand={hand} wrong={wrong} />}
      explain={(hand) => (
        <div className="points-working">
          <ShareSteps steps={shareMethod(hand)} label="From fu to points" />
        </div>
      )}
      onDone={onDone}
      onLeave={onLeave}
    />
  );
}
