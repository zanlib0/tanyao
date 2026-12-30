import { DoraOrder } from '../components/DoraOrder';
import { GuidePage, Section, Tiles } from '../components/GuidePage';
import { SEAT_NAMES, TurnArrow } from '../components/Wall';
import { WallDiagram } from '../components/WallDiagram';
import {
  COPIES_PER_KIND,
  DEAD_WALL_STACKS,
  DRILL_SETS,
  formatTiles,
  getLevel,
  SEATS,
  SIDE_STACKS,
  STACK_TILES,
  WIND_TILES,
  WIND_TRIPLET_EXAMPLES,
  windHan,
  YAKU_RULES,
} from '../rules';
import { Tile } from '../tiles/Tile';
import type { PageProps } from './chapters';

const riichi = getLevel('riichi');
const TILES = riichi.kinds.length * COPIES_PER_KIND;
const WINDS = DRILL_SETS.winds.tiles;
const DEAD_TILES = DEAD_WALL_STACKS * STACK_TILES;

/** What a table playing Family changes to play Riichi: winds, seats, the wall and the deal. */
export function RiichiTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Riichi" next={next} onLeave={onLeave}>
      <p>Riichi is the full mahjong ruleset, building on family mahjong and adding the winds, a wall, two more kinds of Kan, more yaku and finer scoring.</p>
      <p>The app builds no wall.</p>

      <Section title="Winds">
        <ul className="basics__dragons">
          {WINDS.map(({ kind, meaning }) => (
            <li key={kind}>
              <Tiles notation={kind} />
              <span>{meaning}</span>
            </li>
          ))}
        </ul>
        <p>
          Play with {TILES} tiles: add the winds, four of each. Like dragons, they don't make up sequences - only triplets or pairs.
        </p>
        <p>
          Winds and dragons together are called <strong>honours</strong>. They cannot be a part of an All Simples yaku.
        </p>
      </Section>

      <Section title="Seat and round winds">
        <p>
          In each hand everyone is assigned a <strong>seat wind</strong> - the dealer is East, the player on the right of the dealer is South, the player across is West, and the last one is North. The whole table shares the <strong>prevalent wind</strong>.
        </p>
        <p>A standard game length of riichi mahjong ("South game" or hanchan) is two rounds. During the first round the prevalent wind is East. When each player had their turn being dealer and lost it, the prevalent wind becomes South, and another round is played. When the fourth player is dealer during a South round, that's called <strong>all last</strong>. After all last, the game ends.</p>
        <p>Sometimes a shorter game ("East game") is played - in that case, the dealer only goes around the table once and the prevalent wind is always East.</p>
        <p>In the app you get a seat each hand, and the round wind is always East.</p>
        <p>Wind that is neither your seat wind nor the prevalent wind is called a <strong>guest wind</strong>.</p>
        <p>
          A triplet or Kan of either the seat wind or the prevalent wind is a yaku worth {YAKU_RULES['yakuhai-seat-wind']!.han} han. A wind that is both counts twice. A triplet or kan of a guest wind is not a yaku.
        </p>
        <p>In an East round:</p>
        <ul className="wind-examples">
          {WIND_TRIPLET_EXAMPLES.flatMap(({ seat, winds }) =>
            winds.map((wind) => {
              const han = windHan(wind, seat);
              return (
                <li key={`${seat}${wind}`}>
                  <Tiles notation={formatTiles([wind, wind, wind])} />
                  <span>
                    You are {SEAT_NAMES[seat]}
                    <span className="basics__meaning">{han === 0 ? 'No yaku' : `${han} han`}</span>
                  </span>
                </li>
              );
            }),
          )}
        </ul>
      </Section>
      <Section title="Wind order">
        <p>For the purposes of dora indicators, wind tiles are arranged in the seating order: east, south, west, north, and back to east.</p>
        <div className="wind-dora">
          <DoraOrder label="Winds" first={WIND_TILES.east} />
          <p>Press any wind to try it.</p>
        </div>
      </Section>

      <Section title="Seats">
        <p>
          Sit round the table. One player rolls two dice and counts that many players to the right, starting
          with themselves. Whoever the count lands on is the first dealer.
        </p>
        <p>
          As mentioned before, the dealer is <strong>East</strong>. South sits on East’s right, West opposite, North on East’s left.
        </p>
        <ul className="seats" aria-label="Seats from above">
          {SEATS.map((seat) => (
            <li key={seat} className={`seats__${seat}`}>
              <Tile kind={WIND_TILES[seat]} picture />
              <span>{SEAT_NAMES[seat]}</span>
            </li>
          ))}
          <li className="seats__turn" aria-hidden="true">
            <svg className="wall-map" viewBox="-40 -40 80 80">
              <TurnArrow r={30} />
            </svg>
          </li>
        </ul>
        <p>(Note that somewhat confusingly, this is not the way cardinal directions appear on a compass.)</p>
        <p>As before, turn order always passes to the right.</p>
      </Section>

      <Section title="The wall">
        <p>
          Before, we made no requirements as to how the tiles to be drawn are laid out. However, in riichi mahjong, customarily the tiles to draw are arranged in walls. This is done to prevent cheating, as well as to give everyone a predictable draw order.
        </p>
        <p>
          To arrange the walls, first shuffle the tiles face down. Each player builds a row of {SIDE_STACKS} stacks, {STACK_TILES} tiles
          high, and pushes it forward so that the four rows make a square: {TILES} tiles. Then:
        </p>
        <WallDiagram />
      </Section>

      <Section title="The dead wall">
        <p>
          The <strong>dead wall</strong> is always {DEAD_TILES} tiles, going around a corner if the side runs out.
          They are never drawn during a normal turn order.
        </p>
        <p>
          After the deal, turn up the top tile of the third stack, counting from the break: the dora
          indicator. The uradora indicator is the tile under it. This replaces the stack you set aside for
          dora. Kans draw their replacement tiles from here.
        </p>
        <p>
          The dead wall exists to provide some unpredictability to the game: without it, you could always be sure that four copies of a tile are in the draw pool.
        </p>
      </Section>

      <Section title="The deal">
        <p>
          From the break, tiles are drawn from the wall clockwise (unlike the turn order, which goes counterclockwise). The top tile of a stack is drawn before the bottom one.
        </p>
        <p>
          East has {riichi.handSize + 1} tiles and starts by discarding, without a draw. Everyone else starts with {riichi.handSize} tiles.
        </p>
        <p>
          If all tiles are drawn and only the dead wall is left, the hand is a draw.
        </p>
      </Section>

      <Section title="Red fives">
        <p>
          Riichi mahjong tile sets typically include a set of <strong>red fives</strong>: one five in each suit is replaced with the red variant.
        </p>
        <p>Each red five in your winning hand is worth 1 han, like a dora. Also like a dora, it is not considered a yaku - a hand with a red five and no other yaku cannot call ron or tsumo.</p>
        <p>Red fives do not appear in this app.</p>
      </Section>
    </GuidePage>
  );
}
