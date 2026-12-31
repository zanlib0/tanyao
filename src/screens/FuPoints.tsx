import { DoublingDiagram } from '../components/DoublingDiagram';
import { LimitsTable } from '../components/LimitsTable';
import { ShareSteps } from '../components/ShareSteps';
import {
  dealFuPoints,
  LIMIT_HAN,
  paidFor,
  POINTS_EXAMPLES,
  shareMethod,
  windName,
  withComma,
  type FuPoints as Hand,
  type Paid,
} from '../rules';
import { TypedRound } from './TypedRound';

const { nearMangan, manganCap } = POINTS_EXAMPLES;

/** One method for every payment: the fu doubled into a share, and the shares collected. */
export function PointsGuide() {
  return (
    <div className="fu-guide">
      <section>
        <h2>The method</h2>
        <p>From fu and han, work out one share first, then collect the shares:</p>
        <ol className="fu-points__algorithm">
          <li>Start with the fu.</li>
          <li>Double it twice for free.</li>
          <li>Double it once per han. This is one share.</li>
        </ol>

        <p>East pays and is paid double.</p>

        <ul className="fu-points__shares">
          <li>
            <b>East tsumo</b>: each opponent pays 2 shares.
          </li>
          <li>
            <b>Non-East tsumo</b>: East pays 2 shares, the others 1 share each.
          </li>
          <li>
            <b>East ron</b>: discarder pays 6 shares.
          </li>
          <li>
            <b>Non-East ron</b>: discarder pays 4 shares.
          </li>
        </ul>

        <p>Round each payment up to the next 100, never the share.</p>

        <p>
          If a share reaches 2,000, it is capped at 2,000: a mangan, meaning "full score." From {LIMIT_HAN} han, ignore
          fu and use han and the limits table instead.
        </p>

        <LimitsTable />
      </section>

      <section>
        <h2>Worked examples</h2>
        <p>Compare a hand that stays just under the cap with one that reaches it:</p>
        <div className="fu-points__example">
          <h3>
            {nearMangan.fu} fu, {nearMangan.han} han, non-East ron
          </h3>
          <ShareSteps steps={shareMethod(nearMangan)} label="30 fu, 4 han example" />
          <p className="fu-points__note">
            1,920 is under 2,000, so it is not mangan. Near-mangan hands are never rounded up to mangan.
          </p>
        </div>
        <div className="fu-points__example">
          <h3>
            {manganCap.fu} fu, {manganCap.han} han, non-East ron
          </h3>
          <ShareSteps steps={shareMethod(manganCap)} label="40 fu, 4 han example" />
          <p className="fu-points__note">
            2,560 reaches 2,000, so the share stops at 2,000 (mangan), and 8,000 needs no rounding.
          </p>
        </div>
      </section>

      <section>
        <h2>Step through a hand</h2>
        <p>Pick a hand and follow the doubling one step at a time.</p>
        <DoublingDiagram />
      </section>

      <section>
        <h2>Mental-math tips</h2>
        <ul className="fu-points__tips">
          <li>
            <b>2 shares is one extra doubling, 4 shares is two.</b> Below mangan, keep doubling instead of multiplying:
            double once more for a 2-share payment, or twice more for a 4-share non-East ron. For a 6-share East ron,
            add the 4-share and 2-share amounts before rounding.
          </li>
          <li>
            <b>Doubling fu equals adding 1 han.</b> A hand with twice the fu and 1 fewer han has the exact same share:
            60 fu, 2 han pays the same as 30 fu, 3 han, and 40 fu, 2 han matches 20 fu, 3 han.
          </li>
          <li>
            <b>Stop once a share reaches 2,000.</b> 4 han with 40 fu or more (and 3 han with 70 fu or more) is always
            mangan, while 30 fu, 4 han and 60 fu, 3 han stop just short at 1,920.
          </li>
        </ul>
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
