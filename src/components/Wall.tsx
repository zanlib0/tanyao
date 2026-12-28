/** Pictures of the wall of a real set, seen from above, with East at the bottom. */
import {
  breakWall,
  DEAD_WALL_STACKS,
  DORA_EXAMPLES,
  INDICATOR_STACK,
  rollsFor,
  SEATS,
  SIDE_STACKS,
  type WallStack,
  type Wind,
} from '../rules';
import { Tile } from '../tiles/Tile';

export const SEAT_NAMES: Readonly<Record<Wind, string>> = {
  east: 'East',
  south: 'South',
  west: 'West',
  north: 'North',
};

/** A stack's width along the wall and depth across it, and a side's length. */
const WIDE = 15;
const DEEP = 22;
const LONG = SIDE_STACKS * WIDE;
const FAR = DEEP + LONG;
const MIDDLE = DEEP + LONG / 2;

/** Where stacks `from` to `to` of a side lie, counted from its owner's right. */
function place(side: Wind, from: number, to = from) {
  const along = (from - 1) * WIDE;
  const length = (to - from + 1) * WIDE;
  switch (side) {
    case 'east':
      return { x: FAR - along - length, y: FAR, width: length, height: DEEP };
    case 'south':
      return { x: FAR, y: DEEP + along, width: DEEP, height: length };
    case 'west':
      return { x: DEEP + along, y: 0, width: length, height: DEEP };
    case 'north':
      return { x: 0, y: FAR - along - length, width: DEEP, height: length };
  }
}

/** The way turns go: to the right, which from above is anticlockwise. */
export function TurnArrow({ x = 0, y = 0, r = 40 }: { x?: number; y?: number; r?: number }) {
  return (
    <path
      className="wall-map__arrow"
      d={`M${x} ${y + r} A${r} ${r} 0 1 0 ${x - r} ${y} m-7 -9 l7 9 l7 -9`}
    />
  );
}

/** Where each side's name stands, inside the square. */
const NAMES: Readonly<Record<Wind, { x: number; y: number; anchor: 'start' | 'middle' | 'end' }>> = {
  east: { x: MIDDLE, y: FAR - 28, anchor: 'middle' },
  south: { x: FAR - 8, y: MIDDLE, anchor: 'end' },
  west: { x: MIDDLE, y: DEEP + 20, anchor: 'middle' },
  north: { x: DEEP + 8, y: MIDDLE, anchor: 'start' },
};

const same = (a: WallStack, side: Wind, fromRight: number) => a.side === side && a.fromRight === fromRight;

/**
 * The square wall. Left whole, each side shows the dice totals that pick it.
 * With a roll, it is broken there, with the dead wall marked. The break shown must
 * leave its dead wall on South's side, where the labels are laid out for it.
 */
export function WallDiagram({ roll }: { roll?: number }) {
  const broken = roll === undefined ? undefined : breakWall(roll);
  const label = broken
    ? `The wall from above, broken on ${SEAT_NAMES[broken.side]}’s side after ${roll} stacks. The dead wall is the ${DEAD_WALL_STACKS} stacks before the break, and the deal goes on past it.`
    : `The wall from above, a square of four sides of ${SIDE_STACKS} stacks. ${SEATS.map(
        (seat) => `${SEAT_NAMES[seat]}: ${rollsFor(seat).join(', ')}`,
      ).join('. ')}.`;
  const breakAt = DEEP + (roll ?? 0) * WIDE;

  return (
    <svg className="wall-map" viewBox={`-3 -3 ${FAR + DEEP + 6} ${FAR + DEEP + 6}`} role="img" aria-label={label}>
      {SEATS.flatMap((side) =>
        Array.from({ length: SIDE_STACKS }, (_, at) => {
          const fromRight = at + 1;
          const dead = broken?.dead.findIndex((stack) => same(stack, side, fromRight)) ?? -1;
          const { x, y, width, height } = place(side, fromRight);
          const kind = dead === INDICATOR_STACK - 1 ? 'shown' : dead >= 0 ? 'dead' : 'live';
          return (
            <rect
              key={`${side}${fromRight}`}
              className={`wall-map__stack wall-map__stack--${kind}`}
              x={x + 1}
              y={y + 1}
              width={width - 2}
              height={height - 2}
              rx="2"
            />
          );
        }),
      )}
      {SEATS.map((seat) => {
        const { x, y, anchor } = NAMES[seat];
        // Broken, South's side has its own labels, and its name stands low.
        const low = broken && seat === 'south' ? LONG / 2 - 20 : 0;
        return (
          <text key={seat} x={x} y={y + low} textAnchor={anchor}>
            {SEAT_NAMES[seat]}
            {!broken && (
              <tspan className="wall-map__rolls" x={x} dy="18">
                {rollsFor(seat).join(' · ')}
              </tspan>
            )}
          </text>
        );
      })}
      {broken ? (
        <>
          {broken.dead.map(({ side, fromRight }) => (
            <rect key={`${side}${fromRight}`} className="wall-map__ring" {...place(side, fromRight)} />
          ))}
          <path className="wall-map__arrow" d={`M${FAR - 7} ${DEEP + 2} V${breakAt - 3} m-4 -7 l4 7 l4 -7`} />
          <text x={FAR - 16} y={DEEP + 36} textAnchor="end">
            count {roll}
          </text>
          <text x={FAR - 16} y={breakAt - 45} textAnchor="end" className="wall-map__accent">
            dead wall
          </text>
          <path className="wall-map__break" d={`M${FAR - 40} ${breakAt} H${FAR + DEEP + 2}`} />
          <text x={FAR - 46} y={breakAt + 5} textAnchor="end" className="wall-map__accent">
            break
          </text>
          <path className="wall-map__arrow" d={`M${FAR - 7} ${breakAt + 5} v34 m-4 -7 l4 7 l4 -7`} />
          <text x={FAR - 16} y={breakAt + 30} textAnchor="end">
            deal
          </text>
        </>
      ) : (
        <TurnArrow x={MIDDLE} y={MIDDLE} r={34} />
      )}
    </svg>
  );
}

/** The dead wall as the player in front of it sees it, the break at its left. */
export function DeadWall({ kans = 0 }: { kans?: number }) {
  return (
    <span className="dead-wall">
      <span className="dead-wall__ends" aria-hidden="true">
        <span>← break</span>
        <span>rest of the wall →</span>
      </span>
      <ol aria-label="Dead wall, from the break">
        {Array.from({ length: DEAD_WALL_STACKS }, (_, at) => (
          <li key={at}>
            {at >= INDICATOR_STACK - 1 && at < INDICATOR_STACK + kans ? (
              <Tile kind={DORA_EXAMPLES[at - INDICATOR_STACK + 1]![0]} tabIndex={-1} />
            ) : (
              <Tile faceDown />
            )}
            <span aria-hidden="true">{at + 1}</span>
          </li>
        ))}
      </ol>
    </span>
  );
}
