import { Fragment, type ReactNode } from 'react';
import type { Place, TableView, Tile } from '../rules';
import { CallLayout } from './CalledGroup';
import { Kans } from './Kans';
import { Piece } from './Piece';

const NAMES: Readonly<Record<Place, string>> = { you: 'You', left: 'Left', across: 'Across', right: 'Right' };
/** The order they are read in. */
const PLACES: readonly Place[] = ['across', 'left', 'you', 'right'];

/** Someone's newest discards, and where one was taken from them. */
function Seat({ place, table, marked }: { place: Place; table: TableView; marked?: Tile }) {
  const note = place === table.next ? 'Plays next' : table.misses.includes(place) ? 'Misses a turn' : null;
  const discards = table.discards[place];
  const gap = table.group?.from === place ? (table.gapAt ?? discards.length) : undefined;
  return (
    <div className={`call-table__seat call-table__seat--${place}`} role="group" aria-label={NAMES[place]}>
      <span aria-hidden="true">{NAMES[place]}</span>
      <span className="call-table__discards">
        {discards.map((tile, at) => (
          <Fragment key={tile.id}>
            {at === gap && <span className="call-table__gap" />}
            <Piece
              tile={tile}
              newest={tile.id === table.newest?.id}
              sideways={tile.id === table.riichi?.id}
              selected={tile.id === marked?.id}
              tabIndex={-1}
            />
          </Fragment>
        ))}
        {gap === discards.length && <span className="call-table__gap" />}
      </span>
      {note && <span className="call-table__note">{note}</span>}
    </div>
  );
}

/**
 * The table seen from your seat: everyone's discards, and your hand with a called
 * group or closed Kan at its right. Each tile is a `Piece`, for `useTravel`. `corner` holds what
 * works the table, in the space beside the player across. `marked` is a discard to point out,
 * and `children` replace your hand.
 */
export function CallTable({
  table,
  corner,
  marked,
  children,
}: {
  table: TableView;
  corner?: ReactNode;
  marked?: Tile;
  children?: ReactNode;
}) {
  const { hand, drawn, group, closedKan } = table;
  return (
    <div className="call-table">
      {PLACES.map((place) => (
        <Seat key={place} place={place} table={table} marked={marked} />
      ))}
      <div className="call-table__corner">{corner}</div>
      {children ?? (
        <div className="call-table__hand" role="group" aria-label="Your hand">
          <span className="group">
            {hand.map((tile) => (
              <Piece key={tile.id} tile={tile} tabIndex={-1} />
            ))}
          </span>
          {drawn && (
            <span className="call-table__drawn">
              <Piece tile={drawn} drawn tabIndex={-1} />
            </span>
          )}
          {closedKan && <Kans kans={[closedKan]} tabIndex={() => -1} />}
          {group && (
            <CallLayout
              {...group}
              show={(tile, sideways) => <Piece tile={tile} sideways={sideways} tabIndex={-1} />}
            />
          )}
        </div>
      )}
    </div>
  );
}
