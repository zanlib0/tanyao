import { GuidePage, Section, Tiles } from '../components/GuidePage';
import { DeadWall, SEAT_NAMES, TurnArrow, WallDiagram } from '../components/Wall';
import {
  BREAK_EXAMPLE_ROLL,
  COPIES_PER_KIND,
  DEAD_WALL_STACKS,
  DEAL_ROUNDS,
  DEAL_TAKE,
  dealOrder,
  DRILL_SETS,
  formatTiles,
  getLevel,
  INDICATOR_STACK,
  parseTiles,
  SEATS,
  SIDE_STACKS,
  STACK_TILES,
  WIND_EXAMPLE,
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
const CYCLE = [...parseTiles(WIND_EXAMPLE), parseTiles(WIND_EXAMPLE)[0]!];
const DEAD_TILES = DEAD_WALL_STACKS * STACK_TILES;

/** The last stacks of the deal, with who takes each tile. */
const ORDER = dealOrder();
const SINGLES = ORDER.slice(DEAL_ROUNDS * SEATS.length * DEAL_TAKE);
const LAST_STACKS = Array.from({ length: Math.ceil(SINGLES.length / STACK_TILES) }, (_, at) =>
  SINGLES.slice(at * STACK_TILES, (at + 1) * STACK_TILES),
);

/** What a table playing Family changes to play Riichi: winds, seats, the wall and the deal. */
export function RiichiTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Riichi" next={next} onLeave={onLeave}>
      <p>Riichi is Family with the winds, a wall, two more kinds of Kan, more yaku and finer scoring.</p>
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
          Play with {TILES} tiles: add the winds, four of each. Like dragons, they make triplets and pairs,
          never sequences.
        </p>
        <p>
          Winds and dragons are the <strong>honours</strong>. All Simples has neither, and wherever another
          yaku takes a dragon as an honour, a wind does too.
        </p>
        <h3>Seat wind and round wind</h3>
        <p>
          Your seat has a wind, your <strong>seat wind</strong>. The whole table shares the{' '}
          <strong>round wind</strong>, East when a game starts.
        </p>
        <p>In the app you get a seat each hand, and the round wind is always East.</p>
        <p>
          A triplet or Kan of either is a yaku worth {YAKU_RULES['yakuhai-seat-wind']!.han} han. A wind that
          is both counts twice. Any other wind is not a yaku.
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
        <h3>Wind dora</h3>
        <p>East, South, West, North, then East again.</p>
        <span className="basics__cycle">
          {CYCLE.map((kind, at) => (
            <span key={at} className="dora-pair">
              {at > 0 && <span className="dora-pair__next" role="img" aria-label="then" />}
              <Tile kind={kind} tabIndex={-1} />
            </span>
          ))}
        </span>
      </Section>

      <Section title="Seats">
        <p>
          Sit round the table. One player rolls two dice and counts that many players to the right, starting
          with themselves. Whoever is reached is the first dealer.
        </p>
        <p>
          The dealer is <strong>East</strong>. South sits on East’s right, West opposite, North on East’s
          left.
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
        <p>This is not how a compass runs: on a map, East, South, West and North go clockwise.</p>
        <p>Turns pass the same way, to the right.</p>
      </Section>

      <Section title="The wall">
        <p>
          Shuffle the tiles face down. Each player builds a row of {SIDE_STACKS} stacks, {STACK_TILES} tiles
          high, and pushes it forward so that the four rows make a square: {TILES} tiles.
        </p>
        <h3>Which side</h3>
        <p>
          East rolls two dice. Count the total round the sides to the right, starting with East’s own as 1.
        </p>
        <WallDiagram />
        <h3>Where to break it</h3>
        <p>
          On that side, count the same number of stacks from the right end, as its owner sees it. Break the
          wall after them.
        </p>
        <p>A roll of {BREAK_EXAMPLE_ROLL}: South’s side, after the tenth stack.</p>
        <WallDiagram roll={BREAK_EXAMPLE_ROLL} />
      </Section>

      <Section title="The dead wall">
        <p>
          The {DEAD_TILES} tiles to the right of the break, {DEAD_WALL_STACKS} stacks, are the{' '}
          <strong>dead wall</strong>. They are never drawn in turn. If the side runs out, it goes on round the
          corner.
        </p>
        <DeadWall />
        <p>
          After the deal, turn up the top tile of stack {INDICATOR_STACK}, counting from the break: the dora
          indicator. The uradora indicator is the tile under it.
        </p>
        <p>This replaces the stack you set aside for dora. Kans draw their replacement tiles from here.</p>
      </Section>

      <Section title="The deal">
        <p>
          Take tiles from the left of the break, going clockwise, the opposite way to the turns. Take the top
          tile of a stack before the bottom one.
        </p>
        <ol className="basics__steps">
          <li>
            East takes {DEAL_TAKE} tiles (2 stacks), then South, West and North do.
          </li>
          <li>
            Go round {DEAL_ROUNDS} times, until everyone has {DEAL_ROUNDS * DEAL_TAKE}.
          </li>
          <li>Then take one tile each: East, South, West, North.</li>
          <li>East takes one more.</li>
        </ol>
        <p>The last three stacks of the deal, right to left as that side’s owner sees them:</p>
        <ol className="last-stacks" aria-label="The last stacks of the deal">
          {LAST_STACKS.map(([top, bottom], at) => (
            <li key={at}>
              <Tile faceDown />
              <span>Top: {SEAT_NAMES[top!]}</span>
              {bottom && <span>Under: {SEAT_NAMES[bottom]}</span>}
            </li>
          ))}
        </ol>
        <p>
          East has {riichi.handSize + 1} tiles and starts by discarding, without a draw. Everyone else has{' '}
          {riichi.handSize}.
        </p>
        <p>
          South draws next, from where the deal stopped. If nobody has won when only the dead wall is left, the
          hand is a draw.
        </p>
      </Section>

      <Section title="Red fives">
        <p>
          Many sets have <strong>red fives</strong>: one five in each suit is red. If you use them, each
          takes the place of an ordinary five.
        </p>
        <p>Each red five in your winning hand is worth 1 han, like a dora. It is not a yaku.</p>
        <p>The app does not have them.</p>
      </Section>
    </GuidePage>
  );
}
