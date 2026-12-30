import { POINT_STICKS, type PointStick } from '../rules';

/** The dots on each stick, across and down from its middle. Red unless marked. */
const DOTS: Record<PointStick, readonly (readonly [x: number, y: number, other?: 'ink' | 'green'])[]> = {
  100: [-9, -3, 3, 9].flatMap((x) => [[x, -2.5, 'ink'] as const, [x, 2.5, 'ink'] as const]),
  1000: [[0, 0]],
  5000: [[-9, -2.5], [-9, 2.5], [0, 0], [9, -2.5], [9, 2.5]],
  10000: [[-22, 0, 'green'], [-10, 0], [-5, -3], [-5, 3], [0, 0], [5, -3], [5, 3], [10, 0], [22, 0, 'green']],
};

/** One stick, as a picture. */
export function PointStickArt({ value }: { value: PointStick }) {
  return (
    <svg viewBox="-60 -7 120 14" aria-hidden="true">
      <rect x="-59" y="-6" width="118" height="12" rx="3" />
      {DOTS[value].map(([x, y, other]) => (
        <circle key={`${x},${y}`} className={other && `sticks__${other}`} cx={x} cy={y} r="2" />
      ))}
    </svg>
  );
}

/** The point sticks of a set, each with its value. */
export function PointSticks() {
  return (
    <ul className="sticks">
      {POINT_STICKS.map((value) => (
        <li key={value}>
          <PointStickArt value={value} />
          <span>{value.toLocaleString('en')}</span>
        </li>
      ))}
    </ul>
  );
}
