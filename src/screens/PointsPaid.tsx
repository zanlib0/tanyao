import type { CSSProperties } from 'react';
import { HAN_RON_SHARES, shareCount, windName, type Score, type Wind } from '../rules';

/** One share, then who pays how many. */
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
  const { share, shares } = score;
  let who: string;
  if (!shares) {
    who = from
      ? `By Ron: ${HAN_RON_SHARES} shares, ${points(fromDiscarder!)}, from the discarder`
      : `By Tsumo: ${points(each)} from each`;
  } else if (from) {
    // Only the level with fu goes by the players' winds.
    who = `By Ron: ${shareCount(shares.fromDiscarder!)}, ${points(fromDiscarder!)}, from ${windName(from)}`;
  } else if (fromEast === undefined) {
    who = `By Tsumo: ${shareCount(shares.each)}, ${points(each)}, from each`;
  } else {
    who =
      `By Tsumo: ${shareCount(shares.fromEast!)}, ${points(fromEast)}, from East; ` +
      `${shareCount(shares.each)}, ${points(each)}, from each of the others`;
  }
  return (
    <div className="points-paid" style={style}>
      <p>
        A share of <strong>{points(share)}</strong>
      </p>
      <p>{who}</p>
    </div>
  );
}
