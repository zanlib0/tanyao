import { DrawTable } from '../components/DrawTable';
import { GuidePage, Section } from '../components/GuidePage';
import { PointSticks } from '../components/PointSticks';
import { SEAT_NAMES } from '../components/Wall';
import {
  afterHand,
  basePoints,
  COUNTER_POINTS,
  COUNTERS_EXAMPLE,
  DEALER_EXAMPLE,
  drawPayments,
  GAME_ROUNDS,
  paymentFor,
  RIICHI_STICK,
  RIICHI_TILES_LEFT,
  ronPaymentFor,
  SEATS,
  STARTING_POINTS,
  windAfterPass,
  withCounters,
  wrongWinPayment,
} from '../rules';
import type { PageProps } from './chapters';

const points = (paid: number) => paid.toLocaleString('en');
/** An amount and its word, never on two lines. */
const amount = (count: number, word: string) => `${points(count)}\u00a0${word}`;

const { fu, han } = DEALER_EXAMPLE;
const BASE = basePoints(fu, han, 0).points;
const TSUMO = { south: paymentFor(BASE, 'south'), east: paymentFor(BASE, 'east') };
const RON = { south: ronPaymentFor(BASE, 'south'), east: ronPaymentFor(BASE, 'east') };
const COUNTED = {
  ron: withCounters(RON.south, COUNTERS_EXAMPLE),
  tsumo: withCounters(TSUMO.south, COUNTERS_EXAMPLE),
};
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
      <p>The app scores each hand on its own: no running score, counters or Riichi sticks.</p>

      <Section title="Points">
        <p>Everyone starts with {points(STARTING_POINTS)}.</p>
        <PointSticks />
      </Section>

      <Section title="East is paid and pays more">
        <p>
          The dealer, East, is paid about half as much again. When another player wins by Tsumo, East pays
          double.
        </p>
        <p>
          A hand of {amount(fu, 'fu')} and {amount(han, 'han')}, by Tsumo:
        </p>
        <table className="points points--wide">
          <thead>
            <tr>
              <th scope="col">Winner</th>
              <th scope="col">East pays</th>
              <th scope="col">Others each</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">South</th>
              <td>{points(TSUMO.south.fromEast!)}</td>
              <td>{points(TSUMO.south.each)}</td>
            </tr>
            <tr>
              <th scope="row">East</th>
              <td>Nothing</td>
              <td>{points(TSUMO.east.each)}</td>
            </tr>
          </tbody>
        </table>
        <p>
          South wins {points(TSUMO.south.total)} in all, East {points(TSUMO.east.total)}.
        </p>
        <p>The same hand by Ron:</p>
        <table className="points points--wide">
          <thead>
            <tr>
              <th scope="col">Winner</th>
              <th scope="col">Discarder pays</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">South</th>
              <td>{points(RON.south.total)}</td>
            </tr>
            <tr>
              <th scope="row">East</th>
              <td>{points(RON.east.total)}</td>
            </tr>
          </tbody>
        </table>
        <p>East pays nothing extra for discarding the winning tile.</p>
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
        <p>
          In Baby to Family the deal passes after every draw. In Riichi a ready East stays.
        </p>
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
          Each counter adds {COUNTER_POINTS} to the next win. By Ron the discarder pays it all; by Tsumo each
          other player pays{'\u00a0'}
          {PER_PLAYER}.
        </p>
        <p>East lays a 100-point stick on the table for each. It marks the count and is still East’s.</p>
        <p>
          With {amount(COUNTERS_EXAMPLE, 'counters')}, South’s {amount(fu, 'fu')}, {amount(han, 'han')} hand:
        </p>
        <ul className="basics__costs">
          <li>
            Ron: {points(RON.south.total)} + {COUNTERS_EXAMPLE * COUNTER_POINTS} ={' '}
            {points(COUNTED.ron.total)}
          </li>
          <li>
            Tsumo: East pays {points(COUNTED.tsumo.fromEast!)} and the others {points(COUNTED.tsumo.each)}{' '}
            each, {points(COUNTED.tsumo.total)} in all
          </li>
        </ul>
        <p>A win by anyone but East clears the counters, once it is paid.</p>
      </Section>

      <Section title="After a draw">
        <p>
          Ready players show their hands. The others keep theirs hidden. As in Junior, they share{' '}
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
          If someone Rons your Riichi discard, the Riichi does not count: you pay no stick for it.
        </p>
        <p>
          The next winner takes every stick on the table. After a draw they stay there.
        </p>
      </Section>

      <Section title="Two winners">
        <p>If two or three players Ron the same discard, the discarder pays each of them in full.</p>
        <p>
          Counters and Riichi sticks go to only one: the first winner to the discarder’s right. If East is one
          of the winners, East stays and a
          counter is added.
        </p>
      </Section>

      <Section title="The end of the game">
        <p>
          A round lasts until each player has been East and lost the deal. A game is{' '}
          {GAME_ROUNDS.length} rounds: an East round, then a South round.
        </p>
        <p>
          In the South round the round wind is South. The first dealer is East again, and counters carry on.
        </p>
        <p>
          The game ends when the deal passes from the fourth East of the South round. While that East stays,
          play goes on. Most points wins. Sticks left on the table go to nobody.
        </p>
      </Section>

      <Section title="Mistakes">
        <h3>A wrong win</h3>
        <p>
          You say “Ron” or “Tsumo” and cannot win: the hand is not complete, has no yaku, or is furiten for that
          Ron. The app lets this go. A table does not.
        </p>
        <p>
          You pay what a 5{'\u00a0'}han hand, a mangan, takes by Tsumo: {amount(WRONG.other.fromEast!, 'to East')} and{' '}
          {amount(WRONG.other.each, 'to each')} other player. If you are East,{' '}
          {amount(WRONG.east.each, 'to each')}.
        </p>
        <p>
          Deal the hand again, with the same East and counters. Riichi sticks put down in it go back. The same
          happens if your hand after Riichi turns out not to be ready at a draw.
        </p>
        <h3>A wrong call</h3>
        <p>
          You say “Pon”, “Chii” or “Kan” and cannot make that group. There is no payment, but you cannot win this
          hand. Make no more calls and no Riichi. At a draw you are not ready.
        </p>
      </Section>

      <Section title="Say aloud">
        <ul className="basics__costs">
          <li>“Riichi”, as you discard</li>
          <li>“Tsumo”, to win on your draw</li>
          <li>“Ron”, to win on a discard</li>
          <li>“Pon”, “Chii” or “Kan”, to make a group</li>
        </ul>
      </Section>

      <Section title="Good manners">
        <ul className="basics__costs">
          <li>Say the word clearly, then show the tiles.</li>
          <li>Keep the tile you drew apart until you discard.</li>
          <li>Set your discard down so that all see it at once.</li>
          <li>Give the others a moment to call before you draw.</li>
          <li>Draw and discard with one hand.</li>
          <li>Leave other players’ tiles and sticks alone.</li>
          <li>Put payments on the table where everyone can see.</li>
          <li>Do not talk about anyone’s hand during play.</li>
        </ul>
      </Section>
    </GuidePage>
  );
}
