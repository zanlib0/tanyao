import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { HanTable } from '../components/HanTable';
import { PointSticks } from '../components/PointSticks';
import {
  DISCARD_ROW,
  DISCARDS_EXAMPLE,
  formatTiles,
  getLevel,
  parseTiles,
  pointsForHan,
  READY_EXAMPLE,
  readyExampleWaits,
  RIICHI_STICK,
  STARTING_POINTS,
  YAKU_RULES,
} from '../rules';
import type { PageProps } from './chapters';

const baby = getLevel('baby');
const HIGHEST = baby.yaku.reduce((sum, id) => sum + YAKU_RULES[id]!.han, 0);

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
      <p>This is Baby with a real set and four players. In the app you play Baby alone, so there is no Ron.</p>

      <Section title="Setting up">
        <ol className="basics__steps">
          <li>
            Use only the three suits. Everything else stays in the box, flowers, seasons and jokers too. A red
            five is an ordinary five.
          </li>
          <li>Shuffle the tiles face down.</li>
          <li>
            Everyone takes {baby.handSize} tiles. There is no wall: draw from the tiles left face down.
          </li>
          <li>Choose a first dealer. The dealer draws first.</li>
          <li>Draw a tile, then discard one. Play passes to the right.</li>
        </ol>
      </Section>

      <Section title="Discards">
        <p>Put them face up in front of you, in rows of six.</p>
        <Discards />
        <p>The sideways tile marks Riichi.</p>
      </Section>

      <Section title="Winning">
        <p>
          <strong>Tsumo</strong>: your own draw completes your hand. Say “Tsumo” and show it.
        </p>
        <p>
          <strong>Ron</strong>: anyone’s discard completes it. Say “Ron” and show it.
        </p>
        <p>
          Either way you need a yaku. Fully Concealed Hand is only for Tsumo, so to Ron you need All Simples or
          Riichi.
        </p>
        <p>If the tiles run out first, the hand is a draw.</p>
      </Section>

      <Section title="Riichi">
        <p>When you are one tile from winning (ready), you may declare it.</p>
        <HandRow notation={READY_EXAMPLE} />
        <p className="basics__waits">
          This hand wins with <Tiles notation={formatTiles(readyExampleWaits())} />
        </p>
        <ol className="basics__steps">
          <li>Say “Riichi”.</li>
          <li>Put down a {RIICHI_STICK}-point stick.</li>
          <li>Turn your discard sideways.</li>
        </ol>
        <p>
          Your hand is now locked. Discard each tile you draw unless it wins. You can win by Tsumo or Ron.
        </p>
      </Section>

      <Section title="Points">
        <p>Everyone starts with {STARTING_POINTS.toLocaleString('en')} points, kept on paper or in sticks.</p>
        <PointSticks />
        <p>Add up the han of your yaku: up to {HIGHEST} in Baby.</p>
        <HanTable points="Points" />
        <p>
          <strong>Tsumo</strong>: each other player pays you the points.
        </p>
        <p>
          <strong>Ron</strong>: the discarder pays you three times the points.
        </p>
        <p>
          So {HIGHEST} han is {pointsForHan(HIGHEST)} from each player, or {pointsForHan(HIGHEST) * 3} from the
          discarder.
        </p>
        <p>The winner also takes all Riichi sticks on the table. After a draw they stay there.</p>
      </Section>

      <Section title="The next hand">
        <p>A dealer who wins deals again. Otherwise, a draw included, the player to the right deals.</p>
        <p>The game ends when everyone has been dealer and lost it. Most points wins.</p>
      </Section>
    </GuidePage>
  );
}
