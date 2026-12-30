import { CallDiagram } from '../components/CallDiagram';
import { CalledGroup } from '../components/CalledGroup';
import { DrawTable } from '../components/DrawTable';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import {
  COPIES_PER_KIND,
  DRILL_SETS,
  formatTiles,
  getLevel,
  OPEN_HAND_EXAMPLES,
  parseTiles,
  SEVEN_PAIRS_EXAMPLE,
  shapeExample,
} from '../rules';
import type { PageProps } from './chapters';

const junior = getLevel('junior');
const DRAGONS = DRILL_SETS.dragons.tiles;

/** The open hand of the examples, with one of its called groups. */
function OpenHand({ group }: { group: string }) {
  const [called, ...own] = parseTiles(group);
  return (
    <span className="hand-row hand-row--open">
      {OPEN_HAND_EXAMPLES.concealed.split(' ').map((tiles) => (
        <Tiles key={tiles} notation={tiles} />
      ))}
      <CalledGroup called={called!} own={formatTiles(own)} from="across" />
    </span>
  );
}

/** What a table playing Baby changes to play Junior. */
export function JuniorTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Junior" next={next} onLeave={onLeave}>
      <p>Junior mahjong builds on rules from baby mahjong, with these additions.</p>
      <p>The app has no calls and no draw payments, so learn those here.</p>

      <Section title="Add the dragons">
        <ul className="basics__dragons">
          {DRAGONS.map(({ kind, meaning }) => (
            <li key={kind}>
              <Tiles notation={kind} />
              <span>{meaning}</span>
            </li>
          ))}
        </ul>
        <p>
          Play with {junior.kinds.length * COPIES_PER_KIND} tiles: the three suits and the dragons, four of
          each.
        </p>
        <p>Dragons can only make triplets and pairs, never sequences. They also cannot be present in an All Simples hand.</p>
      </Section>

      <Section title="Longer hands">
        <p>Everyone draws {junior.handSize} tiles, which is the regular hand size in riichi mahjong. To win, a player needs four groups and a pair.</p>
        <HandRow notation={shapeExample(junior)} />
      </Section>

      <Section title="Seven pairs">
        <p>There is one exception to the "four groups and a pair" rule: your hand can consist of seven pairs instead.</p>
        <HandRow notation={SEVEN_PAIRS_EXAMPLE} />
        <p>It makes sense to consider going for seven pairs if your hand has four of them to start.</p>
      </Section>

      <Section title="Calling a discard">
        <p>
          You may take another player's newest discard to make a group, before the next player draws. This is
          a <strong>call</strong>.
        </p>
        <p>
          When any other player discards a tile that can complete a triplet in your hand, you may call <strong>pon</strong>.
        </p>
        <p>
          When the player to your left discards a tile that can complete a sequence in your hand, you may call <strong>chii</strong>.
        </p>
        <p>Calling either pon or chii makes your hand <strong>open</strong>. A hand that is not open is said to be <strong>closed</strong>.</p>
        <p>If multiple players want the same discard, ron comes first, then pon, then chii.</p>
        <p>You cannot call pon or chii after riichi, or on the last discard of a hand.</p>
      </Section>

      <Section title="Making the call">
        <CallDiagram />
        <p>
          The called group stays face up to the right of your hand. Its sideways tile shows who discarded it: first
          for left, middle for across, last for right.
        </p>
        <p>
          Your discard right after a call cannot be the same tile as the one you took. If you took the end of
          a sequence, it cannot be the tile for the other end either: take 2 to join your 34, and you cannot
          discard a 2 or a 5 of that suit.
        </p>
        <p>If you take a riichi discard, its owner turns their next discard sideways instead.</p>
      </Section>

      <Section title="Open hands">
        <p>
          Calling chii or pon makes your hand <strong>open</strong> until the end of the hand.
        </p>
        <p>A player with an open hand:</p>
        <ul className="basics__costs">
          <li>Cannot call riichi.</li>
          <li>Cannot get the Seven Pairs yaku.</li>
          <li>Cannot get the Fully Concealed Hand yaku.</li>
          <li>Some of the Junior new yaku are worth 1 han less.</li>
        </ul>
        <p>An open hand still needs at least one yaku to win.</p>
        <h3>No yaku</h3>
        <OpenHand group={OPEN_HAND_EXAMPLES.none} />
        <p>Complete, but it cannot win, by tsumo or ron: the 9s rule out All Simples.</p>
        <h3>All Simples</h3>
        <OpenHand group={OPEN_HAND_EXAMPLES.simple} />
        <p>With 2s instead of 9s it wins, for 1 han.</p>
      </Section>

      <Section title="Exhaustive draw">
        <p>
          If the tiles run out and no player has won, this is called an <strong>exhaustive draw</strong>. Ready players show their hands. They share 3,000 points from those who are not ready.
        </p>
        <p>In an exhaustive draw, a ready hand counts even if it is open or has no yaku.</p>
        <DrawTable />
        <p>If nobody or everybody is ready, nothing is paid.</p>
        <p>As in Baby, riichi sticks stay on the table and the deal passes on.</p>
      </Section>
    </GuidePage>
  );
}
