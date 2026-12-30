import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { WhoPays } from '../components/HanTable';
import { PaymentDiagram } from '../components/PaymentDiagram';
import { PointSticks } from '../components/PointSticks';
import {
  DISCARD_ROW,
  DISCARDS_EXAMPLE,
  formatTiles,
  getLevel,
  parseTiles,
  READY_EXAMPLE,
  readyExampleWaits,
  RIICHI_STICK,
  STARTING_POINTS,
} from '../rules';
import type { PageProps } from './chapters';

const baby = getLevel('baby');

/** One player's discards, in the rows they are laid out in. */
function Discards() {
  const tiles = parseTiles(DISCARDS_EXAMPLE.tiles);
  const rows = Array.from({ length: Math.ceil(tiles.length / DISCARD_ROW) }, (_, row) => row * DISCARD_ROW);
  return (
    <span className="basics__discards">
      {rows.map((start) => (
        <Tiles
          key={start}
          notation={formatTiles(tiles.slice(start, start + DISCARD_ROW))}
          sideways={DISCARDS_EXAMPLE.riichi - start}
        />
      ))}
    </span>
  );
}

/** Everything four people need to play Baby with a real set. */
export function BabyTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Baby" next={next} onLeave={onLeave}>
      <p>Below is all the information you need to play baby mahjong with a real set and four players. In the app’s hand builder you play alone, so there are a few differences.</p>

      <Section title="Setting up the game">
        <ol className="basics__steps">
          <li>
            Use only the three suits: 1-9 of dots, bamboo, and characters, for a total of 108 tiles. Leave everything else in the box.
          </li>
          <li>Shuffle the tiles face down and place them in a way that is convenient for all players to draw.</li>
          <li>
            Everyone takes {baby.handSize} tiles.
          </li>
          <li>Randomly choose a first dealer. The dealer draws first.</li>
          <li>Draw a tile, then discard one. Play passes to the <strong>right</strong>.</li>
        </ol>
      </Section>

      <Section title="Discards">
        <p>Put them face up in front of you, in rows of six. Your discard area is commonly called the <strong>river</strong>.</p>
        <Discards />
        <p>The sideways tile is used to mark Riichi.</p>
      </Section>

      <Section title="Winning">
        <p>When you get to the point where you need to only draw one tile to complete your hand, you are said to be <strong>ready</strong>. It's a good idea to remember which possible tiles complete your hand - these are your <strong>waits</strong>. When your hand is ready, you can win in one of two ways:</p>
        <p>
          <strong>Tsumo</strong>: when you draw one of your waits, you win by self-draw. Say "tsumo" and show your hand.
        </p>
        <p>
          <strong>Ron</strong>: when another player discards one of your waits, that player is said to have "dealt in." Say "ron" before the next player draws, and show your hand.
        </p>
        <p>
          Either way, to win your hand also needs a yaku.
        </p>
        <p>If the tiles run out before anyone's hand is completed, the hand is a draw.</p>
      </Section>

      <Section title="Riichi">
        <p>When you are one tile from winning (ready), you may make a bet that you'll complete the hand before anyone else. This bet is called "riichi" (in English also sometimes "reach"), and is a feature unique to Japanese mahjong.</p>
        <HandRow notation={READY_EXAMPLE} />
        <p className="basics__waits">
          This hand wins with <Tiles notation={formatTiles(readyExampleWaits())} />
        </p>

        <p>When your hand is ready, to declare Riichi:</p>
        <ol className="basics__steps">
          <li>Say "Riichi".</li>
          <li>Put down a {RIICHI_STICK.toLocaleString('en')}-point stick.</li>
          <li>Turn your next discard sideways.</li>
        </ol>
        <p>
          Your hand is now locked - you cannot discard any other tile than the one you've just drawn. You can win by tsumo or ron.
        </p>
      </Section>

      <Section title="Points">
        <p>Everyone starts with {STARTING_POINTS.toLocaleString('en')} points, kept on paper or in sticks.</p>
        <PointSticks />
        <p>Add up the han of your yaku. The table shows how much each share is worth per han.</p>
        <PaymentDiagram />
        <WhoPays />
        <p>The winner also takes all Riichi sticks on the table. After a draw they stay there.</p>
        <p>
          If two or three players Ron the same discard, the discarder pays each winner in full. The Riichi sticks go to only one: the first winner to the discarder's right.
        </p>
      </Section>

      <Section title="The next hand">
        <p>A dealer who wins stays as the dealer. If someone else wins, or the hand is a draw, the player to the right becomes dealer.</p>
        <p>The game ends when the fourth player loses the dealer status. The player with the most points at the end of the round wins.</p>
      </Section>
    </GuidePage>
  );
}
