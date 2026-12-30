import { GroupedHand } from '../components/GroupedHand';
import { GuidePage, Section } from '../components/GuidePage';
import { PaymentTable } from '../components/PaymentTable';
import { ShareSteps } from '../components/ShareSteps';
import { fuShares, LIMIT_HAN, SCORING_EXAMPLE, scoringExample } from '../rules';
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
        <p>Counting han teaches this.</p>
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
          From {LIMIT_HAN} han, ignore the fu: the han alone set the share.
        </p>
        <p>Counting fu teaches this. Fu drill: pieces and Fu drill: hands practise it.</p>
      </Section>

      <Section title="3. One share">
        <p>The fu and han make one share. Every winning hand gets the two free doublings.</p>
        <ShareSteps steps={steps.slice(0, 3)} label="From fu to one share" />
        <p>From fu to points teaches this. Points drill practises it.</p>
      </Section>

      <Section title="4. Who pays">
        <p>By Tsumo, East owes {WORDS[owed.fromEast!]} shares and the others {WORDS[owed.each]} each.</p>
        <ShareSteps steps={steps.slice(3)} label="From one share to payments" />
        <PaymentTable win={paid} paid />
        <p>By Ron, the discarder pays all {byRon}.</p>
        <p>From fu to points teaches this too, and Points drill practises it.</p>
      </Section>
    </GuidePage>
  );
}
