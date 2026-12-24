import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import type { Discard } from '../rules';

const PER_ROW = 6;

/** The discards, in rows of six as at a real table. */
export function River({ discards, showNames }: { discards: readonly Discard[]; showNames: boolean }) {
  const rows = Array.from({ length: Math.ceil(discards.length / PER_ROW) }, (_, row) =>
    discards.slice(row * PER_ROW, (row + 1) * PER_ROW),
  );
  return (
    <Roving className="river" label="Discards" count={discards.length}>
      {(tabIndex) => (
        <>
          {discards.length === 0 && (
            <p className="river__empty">Your discards go here, six to a row.</p>
          )}
          {rows.map((row, at) => (
          <div className="river__row" key={at}>
            {row.map((discard, index) => (
              <Piece
                key={discard.tile.id}
                tile={discard.tile}
                sideways={discard.riichi}
                showName={showNames}
                tabIndex={tabIndex(at * PER_ROW + index)}
              />
            ))}
          </div>
          ))}
        </>
      )}
    </Roving>
  );
}
