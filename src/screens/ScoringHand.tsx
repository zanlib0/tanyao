import { GroupedHand } from '../components/GroupedHand';
import { GuidePage, Section } from '../components/GuidePage';
import { PaymentTable } from '../components/PaymentTable';
import { CHART_LIMITS, explainWorth, SCORING_EXAMPLE, scoringExample } from '../rules';
import type { PageProps } from './chapters';
import { FuTable } from './FuWorking';

const WIN = scoringExample();
const { score, paid } = WIN;
const { seat } = SCORING_EXAMPLE;
const fu = score.fu!;
/** The doubling, then the multiple of it that the hand is worth. */
const WORTH_STEPS = explainWorth(score, seat).slice(0, 2);
const points = (amount: number) => amount.toLocaleString('en');
const { fromEast, each, total } = score.payment;

/** One winning hand, from its yaku to what each player pays: the start of Hand scoring. */
export function ScoringHand({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Scoring a hand" className="basics scoring" next={next} onLeave={onLeave}>
      <p>
        A phone app can score a hand for you at the table, so learning this is optional. Here one winning hand
        goes through every step.
      </p>

      <Section title="The hand">
        <GroupedHand win={WIN} label="Example hand" still />
        <p>
          You are South, in an East round, and have not declared Riichi. You held 4 and 6 of bamboo and drew
          the 5 yourself: Tsumo. There is no dora.
        </p>
      </Section>

      <Section title="1. Yaku and han">
        <table className="yaku" aria-label="Yaku">
          <tbody>
            {score.yaku.map(({ name, han }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{han} han</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{score.han} han</td>
            </tr>
          </tfoot>
        </table>
        <p>The Red dragons are the Dragon Triplet. Dora would add han too.</p>
      </Section>

      <Section title="2. Fu">
        <p>Fu are a second number beside han, for how the hand was built and won. Add up each part:</p>
        <FuTable fu={fu} />
        <ul className="basics__costs">
          <li>Base: where the count starts. Seven Pairs and Pinfu have set totals instead.</li>
          <li>Self-draw: for Tsumo.</li>
          <li>Concealed triplet: three alike, none taken from a discard. Dragons, like winds, 1s and 9s, count double.</li>
          <li>Seat wind pair: you are South, and the pair is South.</li>
          <li>Closed wait: only the middle tile, the 5, finishes 4 and 6.</li>
          <li>The sum is rounded up to the next 10.</li>
        </ul>
        <p>
          From {CHART_LIMITS[0]} han, ignore the fu: the han alone set what the hand is worth.
        </p>
        <p>Counting fu teaches this. Fu drill: pieces and Fu drill: hands practise it.</p>
      </Section>

      <Section title="3. What it is worth">
        <p>
          Double the fu twice, then once for each han. A player who is not East takes 4 times that, rounded up
          to the next 100.
        </p>
        <ol className="basics__steps" aria-label="From fu and han to points">
          {WORTH_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>
          The hand is worth <strong>{points(score.worth)}</strong> points.
        </p>
        <p>From fu to points teaches this. Points drill practises it.</p>
      </Section>

      <Section title="4. Who pays">
        <PaymentTable win={paid} paid />
        <p>
          By Tsumo, East pays half and the others a quarter each, every payment rounded up to the next 100. East
          pays {points(fromEast!)} and the others {points(each)} each. That is {points(total)}, a little over
          the {points(score.worth)} it is worth, because of the rounding.
        </p>
        <p>By Ron, the discarder alone pays what a hand is worth.</p>
        <p>From fu to points teaches this too, and Points drill practises it.</p>
      </Section>
    </GuidePage>
  );
}
