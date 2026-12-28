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
      <p>Junior is Baby with these changes, plus dora and more yaku.</p>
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
        <p>Dragons make triplets and pairs, never sequences. All Simples has none.</p>
      </Section>

      <Section title="Longer hands">
        <p>Everyone takes {junior.handSize} tiles. A win is four groups and a pair.</p>
        <HandRow notation={shapeExample(junior)} />
      </Section>

      <Section title="Seven pairs">
        <p>Seven different pairs win too. Four of a kind is not two pairs.</p>
        <HandRow notation={SEVEN_PAIRS_EXAMPLE} />
      </Section>

      <Section title="Calling a discard">
        <p>
          You may take another player’s newest discard to make a group, before the next player draws. This is
          a <strong>call</strong>.
        </p>
        <p>
          <strong>Pon</strong>: anyone’s discard, to make a triplet with two you hold.
        </p>
        <p>
          <strong>Chii</strong>: only the discard of the player on your left, to finish a sequence.
        </p>
        <p>If players want the same discard, Ron comes first, then Pon, then Chii.</p>
        <p>You cannot call Pon or Chii after Riichi, or on the last discard of a hand.</p>
      </Section>

      <Section title="Making the call">
        <CallDiagram />
        <p>
          The group stays face up to the right of your hand. Its sideways tile shows who discarded it: first
          for left, middle for across, last for right.
        </p>
        <p>
          Your discard right after a call cannot be the same tile as the one you took. If you took the end of
          a sequence, it cannot be the tile for the other end either: take 2 to join your 34, and you cannot
          discard a 2 or a 5 of that suit.
        </p>
        <p>If you take a Riichi discard, its owner turns their next discard sideways instead.</p>
      </Section>

      <Section title="Open hands">
        <p>
          A call makes your hand <strong>open</strong> until it ends. Winning by Ron is not a call: without
          one, your hand stays <strong>closed</strong>.
        </p>
        <p>An open hand gives up:</p>
        <ul className="basics__costs">
          <li>Riichi</li>
          <li>Fully Concealed Hand</li>
          <li>Seven Pairs</li>
          <li>1 han from some of Junior’s new yaku</li>
        </ul>
        <p>It still needs a yaku to win.</p>
        <h3>No yaku</h3>
        <OpenHand group={OPEN_HAND_EXAMPLES.none} />
        <p>Complete, but it cannot win, by Tsumo or Ron: the 9s rule out All Simples.</p>
        <h3>All Simples</h3>
        <OpenHand group={OPEN_HAND_EXAMPLES.simple} />
        <p>With 2s instead of 9s it wins, for 1 han.</p>
      </Section>

      <Section title="Draws">
        <p>
          If the tiles run out, ready players show their hands. They share 3,000 points from those who are not
          ready.
        </p>
        <p>A ready hand counts even if it is open or has no yaku.</p>
        <DrawTable />
        <p>If nobody or everybody is ready, nothing is paid.</p>
        <p>As in Baby, Riichi sticks stay on the table and the deal passes on.</p>
      </Section>
    </GuidePage>
  );
}
