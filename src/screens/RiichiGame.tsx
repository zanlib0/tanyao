import { DrawTable } from '../components/DrawTable';
import { FuPaymentDiagram } from '../components/FuPaymentDiagram';
import { GuidePage, Section } from '../components/GuidePage';
import { PayRules } from '../components/PayRules';
import { PointSticks } from '../components/PointSticks';
import { SEAT_NAMES } from '../components/Wall';
import {
  afterHand,
  basePoints,
  COUNTER_POINTS,
  DEALER_EXAMPLE,
  drawPayments,
  GAME_ROUNDS,
  MANGAN_SHARE,
  RIICHI_STICK,
  RIICHI_TILES_LEFT,
  SEATS,
  STARTING_POINTS,
  windAfterPass,
  wrongWinPayment,
} from '../rules';
import type { PageProps } from './chapters';

const points = (paid: number) => paid.toLocaleString('en');
/** An amount and its word, never on two lines. */
const amount = (count: number, word: string) => `${points(count)}\u00a0${word}`;

const { fu, han } = DEALER_EXAMPLE;
const SHARE = basePoints(fu, han, 0).points;
const PER_PLAYER = COUNTER_POINTS / 3;
const WRONG = { other: wrongWinPayment('south'), east: wrongWinPayment('east') };
/** All of the draw payments, however many are ready. */
const POOL = drawPayments(1).gets;

const AFTER = [
  { hand: 'East wins', result: afterHand(['east']) },
  { hand: 'Another player wins', result: afterHand(['south']) },
  { hand: 'Draw, East ready', result: afterHand([], true) },
  { hand: 'Draw, East not ready', result: afterHand([], false) },
];

/** How the hands of Riichi join into a game, and how to behave at it. */
export function RiichiGame({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="A whole game" next={next} onLeave={onLeave}>
      <p>At a table, one hand leads to the next, and the points carry over.</p>
      <p>
        When a hand is won, its value is expressed by han and fu. You should be quite familiar with han by now: you get them by completing yaku. Each hand also has fu, a second number beside its han for how it was built and won. Below 5 han, the two together determine how much a hand is worth.
      </p>
      <p>A phone app can count fu for you. To learn it, see <a href="/scoring">Hand scoring</a> at the end of the road.</p>

      <Section title="Points">
        <p>Everyone starts with {points(STARTING_POINTS)}.</p>
        <PointSticks />
      </Section>

      <Section title="Payouts">
        <p>
          Once the hand's fu and han values are determined, they have to be converted into a point share value. For example, {amount(fu, 'fu')} and {amount(han, 'han')} make a share of {points(SHARE)}. East, the dealer, counts for double when paying and being paid.
        </p>
        <PayRules />
      </Section>

      <Section title="Who deals next">
        <table className="points points--wide">
          <thead>
            <tr>
              <th scope="col">The hand</th>
              <th scope="col">East next</th>
              <th scope="col">Counters</th>
            </tr>
          </thead>
          <tbody>
            {AFTER.map(({ hand, result }) => (
              <tr key={hand}>
                <th scope="row">{hand}</th>
                <td>{result.eastStays ? 'Stays' : 'Passes'}</td>
                <td>{result.counters === 'add' ? 'One more' : 'Cleared'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>When the deal passes, the player on East’s right is the new East, and every seat wind moves:</p>
        <ul className="basics__costs">
          {SEATS.map((seat) => (
            <li key={seat}>
              {SEAT_NAMES[seat]} becomes {SEAT_NAMES[windAfterPass(seat)]}
            </li>
          ))}
        </ul>
        <p>Nobody changes chairs. Shuffle, build the wall again, and the new East rolls to break it.</p>
      </Section>

      <Section title="Counters">
        <p>
          Counters (Japanese: "honba") is a point bonus. Each honba counter adds {COUNTER_POINTS} points to a winning hand's score.
        </p>
        <p>
          The first hand starts with no honba counters. If a hand ends in a draw, or by the dealer winning, a honba counter is added. If a hand ends by a non-dealer winning, the counters are returned to their owner's point pool.</p>
        <p>To add a counter, the dealer lays a 100-point stick on the table for each. It is only used to mark the count - the points are still in the dealer's point pool.
        </p>
        <FuPaymentDiagram />
        <p>Note that unlike shares, honba payout is not increased for being a dealer: in the case of tsumo it's split equally, and in the case of ron is paid in full by the player who dealt in.
        </p>
      </Section>

      <Section title="Exhaustive draw">
        <p>When the last tile before the dead wall is drawn and no one has won, the hand ends in an <strong>exhaustive draw</strong>.</p>
        <p>
          Ready players show their hands. The others keep theirs hidden. The ready players share{' '}
          {amount(POOL, 'points')}:
        </p>
        <DrawTable />
        <p>If nobody or everybody is ready, nothing is paid. Counters add nothing here.</p>
        <p>A ready hand counts even if it is open, has no yaku or is furiten.</p>
      </Section>

      <Section title="Declaring Riichi">
        <p>
          You need {amount(RIICHI_STICK, 'points')} for the stick, and at least{' '}
          {amount(RIICHI_TILES_LEFT, 'tiles')} still to draw in the wall. The dead wall does not count.
        </p>
        <p>
          If someone Rons your Riichi discard, the Riichi is considered to not have occurred, and you keep your riichi stick.
        </p>
        <p>
          The next winner takes every riichi stick on the table. After a draw the sticks stay on the table and pass to the next hand.
        </p>
      </Section>

      <Section title="Multiple winners">
        <p>If a player deals in to two or more players (two or more players call ron on the same discarded tile), that player pays each of them in full.</p>
        <p>
          Counters and Riichi sticks are paid out only to the first winner to the discarder’s right. If East is one
          of the winners, the game is considered to have been won by a dealer, so the seat winds don't change and a honba counter is added.
        </p>
      </Section>

      <Section title="The end of the game">
        <p>
          A round lasts until each player has been East and lost the deal. A standard game length is{' '}
          {GAME_ROUNDS.length} rounds: an East round, then a South round.
        </p>
        <p>
          In the South round the prevalent wind is South. The first dealer is East again, and counters carry on.
        </p>
        <p>
          The game ends when the dealer woud pass from the fourth player of the South round. At the end of that hand, whoever has most points wins.
        </p>
      </Section>
    </GuidePage>
  );
}
