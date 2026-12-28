import { Fragment, type ReactNode } from 'react';
import { calledAt, parseTiles, type Opponent, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/** The tiles of a called group in the order they lie, the one taken where `from` puts it. */
export function calledOrder<T>(called: T, own: readonly T[], from: Opponent, added?: T): T[] {
  const tiles = [...own];
  tiles.splice(calledAt(from, own.length + 1), 0, ...(added === undefined ? [called] : [added, called]));
  return tiles;
}

/**
 * A group made with another player's discard, as it lies on the table. With a
 * fourth tile added to it, that one lies sideways beyond the tile taken.
 */
export function CallLayout<T>({
  called,
  own,
  from,
  added,
  show,
}: {
  called: T;
  own: readonly T[];
  from: Opponent;
  added?: T;
  show: (tile: T, sideways: boolean) => ReactNode;
}) {
  const at = calledAt(from, own.length + 1);
  const tiles = [...own];
  tiles.splice(at, 0, called);
  // Its own class keeps the bottoms level, wherever the group is put.
  return (
    <span className="group called-group">
      {tiles.map((tile, index) =>
        index === at && added !== undefined ? (
          <span key={index} className="added-kan">
            {show(added, true)}
            {show(tile, true)}
          </span>
        ) : (
          <Fragment key={index}>{show(tile, index === at)}</Fragment>
        ),
      )}
    </span>
  );
}

/** A called group as a picture. */
export function CalledGroup({
  called,
  own,
  from,
  added,
}: {
  called: TileKind;
  /** The tiles that were in the hand, in notation. */
  own: string;
  from: Opponent;
  added?: TileKind;
}) {
  return (
    <CallLayout
      called={called}
      own={parseTiles(own)}
      from={from}
      added={added}
      show={(kind, sideways) => <Tile kind={kind} sideways={sideways} tabIndex={-1} />}
    />
  );
}
