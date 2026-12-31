import { GroupedHand } from '../components/GroupedHand';
import { GuidePage, Section } from '../components/GuidePage';
import { PaymentTable } from '../components/PaymentTable';
import { ShareSteps } from '../components/ShareSteps';
import { FU_CHART, fuShares, LIMIT_HAN, SCORING_EXAMPLE, scoringExample } from '../rules';
import type { PageProps } from './chapters';
import { FuTable } from './FuWorking';

const WIN = scoringExample();
const { score, paid, steps, byRon } = WIN;
const fu = score.fu!;
const owed = fuShares(SCORING_EXAMPLE.seat, true);
/** A count of shares, as a word. */
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

/** One winning hand, from its yaku to what each player pays: the start of Hand scoring. */
export function ScoringHand({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Scoring a hand" className="basics scoring" next={next} onLeave={onLeave}>
      <p>
        A phone app can score a hand for you at the table, so learning this is optional. The chapters after this teach
        and practise each step in detail.
      </p>

      <Section title="The three steps">
        <p>Scoring any winning hand takes three steps:</p>
        <ol className="basics__steps">
          <li>
            <strong>Count han</strong> (yaku and dora): from {LIMIT_HAN} han, skip fu and use the limits table.
          </li>
          <li>
            <strong>Otherwise (1-{LIMIT_HAN - 1} han), count fu.</strong>
          </li>
          <li>
            <strong>Double fu and han into one share,</strong> then multiply by who pays.
          </li>
        </ol>
      </Section>

      <Section title="The hand">
        <GroupedHand win={WIN} label="Example hand" still />
        <p>
          You are South in an East round, and you did not declare riichi. You held 4 and 6 of bamboo and drew the 5
          yourself (tsumo). There is no dora.
        </p>
      </Section>

      <Section title="1. Count han">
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
        <p>
          The Red dragons score Dragon Triplet, and drawing the winning tile yourself in a closed hand scores Fully
          Concealed Hand. Dora would add han too. Since {score.han} han is under {LIMIT_HAN}, move on to fu.
        </p>
      </Section>

      <Section title="2. Count fu">
        <p>
          Start at {FU_CHART.base} base fu for a standard hand, scan raw fu in WWPT order (win, wait, pair, triplets),
          then round up to the next {FU_CHART.step}:
        </p>
        <FuTable fu={fu} />
        <p>
          Here tsumo adds 2, the gap wait on 5 of bamboo adds 2, the South seat wind pair adds 2, and the closed
          triplet of Red dragons adds 8. That gives {fu.sum}, which rounds up to {fu.total} fu. Counting fu covers
          every case, including Seven Pairs and Pinfu.
        </p>
      </Section>

      <Section title="3. Share and payments">
        <h3>One share</h3>
        <p>Double the fu twice for free, then once per han to get one share:</p>
        <ShareSteps steps={steps.slice(0, 3)} label="From fu to one share" />

        <h3>Who pays</h3>
        <p>
          East pays and is paid double. By tsumo, East owes {WORDS[owed.fromEast!]} shares and the others{' '}
          {WORDS[owed.each]} each, with each payment rounded up to the next 100:
        </p>
        <ShareSteps steps={steps.slice(3)} label="From one share to payments" />
        <PaymentTable win={paid} paid />
        <p>By ron, the discarder pays all {byRon}.</p>
      </Section>
    </GuidePage>
  );
}
