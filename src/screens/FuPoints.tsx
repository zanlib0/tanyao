import { LimitsTable } from '../components/LimitsTable';
import { ShareSteps } from '../components/ShareSteps';
import {
  dealFuPoints,
  paidFor,
  shareMethod,
  windName,
  withComma,
  type FuPoints as Hand,
  type Paid,
} from '../rules';
import { TypedRound } from './TypedRound';

/** One method for every payment: the fu doubled into a share, and the shares collected. */
export function PointsGuide() {
  return (
    <div className="fu-guide">
      <section>
        <h2>The method</h2>
        <p>
          Once we have the fu and han, calculating the exact value of the hand is relatively straightforward.
        </p>
        <ol>
          <li>Start with the fu.</li>
          <li>Then double it twice for free.</li>
          <li>Then double it once per han. This is one share.</li>
        </ol>

        <p>The dealer pays and is paid double.</p>

        <ul>
          <li><strong>Dealer tsumo</strong>: everyone pays the winner 2 shares each.</li>
          <li><strong>Non-dealer tsumo</strong>: dealer pays the winner 2 shares, others pay the winner 1 share.</li>
          <li><strong>Dealer ron</strong>: discarder pays the winner 6 shares.</li>
          <li><strong>Non-dealer ron</strong>: discarder pays the winner 4 shares.</li>
        </ul>

        <p>Each payment is rounded up to the next 100, never the share.</p>

        <p>If a share exceeds 2,000, that’s a mangan, meaning “full score.” From that point, ignore fu, and use han and the limits table instead to calculate share value.</p>

        <LimitsTable />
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
