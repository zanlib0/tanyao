import type { CSSProperties } from 'react';
import { HAN_RON_SHARES, windName, type Score, type Wind } from '../rules';

/** One share, or with fu what the hand is worth, then who pays. */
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
  const { fromEast, fromDiscarder, each } = score.payment;
  const { share } = score;
  // Only the level with fu goes by the players' winds.
  const discarder = from && score.base !== undefined ? windName(from) : 'the discarder';
  return (
    <div className="points-paid" style={style}>
      <p>
        {share === undefined ? (
          <>
            <strong>{points(score.worth)}</strong> points
          </>
        ) : (
          <>
            A share of <strong>{points(share)}</strong>
          </>
        )}
      </p>
      <p>
        {from
          ? share === undefined
            ? `By Ron: ${discarder} pays it all`
            : `By Ron: ${HAN_RON_SHARES} shares, ${points(fromDiscarder!)}, from the discarder`
          : share !== undefined
            ? `By Tsumo: ${points(each)} from each`
            : fromEast === undefined
              ? `By Tsumo: the other three pay ${points(each)} each`
              : `By Tsumo: East pays ${points(fromEast)}, the others ${points(each)} each`}
      </p>
    </div>
  );
}
