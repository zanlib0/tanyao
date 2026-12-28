import type { CSSProperties } from 'react';
import { windName, type Score, type Wind } from '../rules';

/** What the hand is worth, then who pays it. */
export function PointsPaid({
  score,
  from,
  style,
}: {
  score: Score;
  /** Who pays for a Ron; null for a self-draw. */
  from: Wind | null;
  style?: CSSProperties;
}) {
  const points = (paid: number) => paid.toLocaleString('en');
  const { fromEast, each } = score.payment;
  // Only the level with fu goes by the players' winds.
  const discarder = from && score.base !== undefined ? windName(from) : 'the discarder';
  return (
    <div className="points-paid" style={style}>
      <p>
        <strong>{points(score.worth)}</strong> points
      </p>
      <p>
        {from
          ? `By Ron: ${discarder} pays it all`
          : fromEast === undefined
            ? `By Tsumo: the other three pay ${points(each)} each`
            : `By Tsumo: East pays ${points(fromEast)}, the others ${points(each)} each`}
      </p>
    </div>
  );
}
