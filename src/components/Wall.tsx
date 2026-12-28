/** Pictures of a real table: the names of the seats, the way turns go and the dead wall. */
import { DEAD_WALL_STACKS, DORA_EXAMPLES, INDICATOR_STACK, type Wind } from '../rules';
import { Tile } from '../tiles/Tile';

export const SEAT_NAMES: Readonly<Record<Wind, string>> = {
  east: 'East',
  south: 'South',
  west: 'West',
  north: 'North',
};

/** The way turns go: to the right, which from above is anticlockwise. */
export function TurnArrow({ x = 0, y = 0, r = 40 }: { x?: number; y?: number; r?: number }) {
  return (
    <path
      className="wall-map__arrow"
      d={`M${x} ${y + r} A${r} ${r} 0 1 0 ${x - r} ${y} m-7 -9 l7 9 l7 -9`}
    />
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
