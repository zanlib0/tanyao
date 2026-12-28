import { GuidePage, Section, Tiles } from '../components/GuidePage';
import { SEAT_NAMES, TurnArrow } from '../components/Wall';
import { WallDiagram } from '../components/WallDiagram';
import {
  COPIES_PER_KIND,
  DEAD_WALL_STACKS,
  DRILL_SETS,
  formatTiles,
  getLevel,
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
        <WallDiagram />
      </Section>

      <Section title="The dead wall">
        <p>
          The <strong>dead wall</strong> is always {DEAD_TILES} tiles, round a corner if the side runs out.
          They are never drawn in turn.
        </p>
        <p>
          After the deal, turn up the top tile of the third stack, counting from the break: the dora
          indicator. The uradora indicator is the tile under it. This replaces the stack you set aside for
          dora. Kans draw their replacement tiles from here.
        </p>
      </Section>

      <Section title="The deal">
        <p>
          From the break, tiles leave the wall clockwise, the opposite way to the turns, and the top tile of
          a stack before the bottom one.
        </p>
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
