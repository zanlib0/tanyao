import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import type { Discard } from '../rules';

const PER_ROW = 6;

/** The discards, in rows of six as at a real table. */
export function River({ discards }: { discards: readonly Discard[]}) {
  const rows = Array.from({ length: Math.ceil(discards.length / PER_ROW) }, (_, row) =>
    discards.slice(row * PER_ROW, (row + 1) * PER_ROW),
  );
  return (
    <Roving className="river" label="Discards" count={discards.length}>
      {(tabIndex) => (
        <>
          {discards.length === 0 && (
            <div className="river__row" aria-hidden="true">
              {Array.from({ length: PER_ROW }, (_, slot) => (
                <span className="river__slot" key={slot} />
              ))}
            </div>
          )}
          {rows.map((row, at) => (
          <div className="river__row" key={at}>
            {row.map((discard, index) => (
              <Piece
                key={discard.tile.id}
                tile={discard.tile}
                sideways={discard.riichi}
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
