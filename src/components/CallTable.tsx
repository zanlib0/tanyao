import type { ReactNode } from 'react';
import type { Place, TableView } from '../rules';
import { CallLayout } from './CalledGroup';
import { Piece } from './Piece';

const NAMES: Readonly<Record<Place, string>> = { you: 'You', left: 'Left', across: 'Across', right: 'Right' };
/** The order they are read in. */
const PLACES: readonly Place[] = ['across', 'left', 'you', 'right'];

/** Someone's newest discards, and where one was taken from them. */
function Seat({ place, table }: { place: Place; table: TableView }) {
  const note = place === table.next ? 'Plays next' : table.misses.includes(place) ? 'Misses a turn' : null;
  return (
    <div className={`call-table__seat call-table__seat--${place}`} role="group" aria-label={NAMES[place]}>
      <span aria-hidden="true">{NAMES[place]}</span>
      <span className="call-table__discards">
        {table.discards[place].map((tile) => (
          <Piece key={tile.id} tile={tile} newest={tile.id === table.newest?.id} tabIndex={-1} />
        ))}
        {table.group?.from === place && <span className="call-table__gap" />}
      </span>
      {note && <span className="call-table__note">{note}</span>}
    </div>
  );
}

/**
 * The table seen from your seat: everyone's discards, and your hand with a called
 * group at its right. Each tile is a `Piece`, for `useTravel`. `corner` holds what
 * works the table, in the space beside the player across.
 */
export function CallTable({ table, corner }: { table: TableView; corner?: ReactNode }) {
  const { hand, group } = table;
  return (
    <div className="call-table">
      {PLACES.map((place) => (
        <Seat key={place} place={place} table={table} />
      ))}
      <div className="call-table__corner">{corner}</div>
      <div className="call-table__hand" role="group" aria-label="Your hand">
        <span className="group">
          {hand.map((tile) => (
            <Piece key={tile.id} tile={tile} tabIndex={-1} />
          ))}
        </span>
        {group && (
          <CallLayout
            {...group}
            show={(tile, sideways) => <Piece tile={tile} sideways={sideways} tabIndex={-1} />}
          />
        )}
      </div>
    </div>
  );
}
