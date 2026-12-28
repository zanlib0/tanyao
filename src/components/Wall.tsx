/** Pictures of a real table: the names of the seats and the way turns go. */
import type { Wind } from '../rules';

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
