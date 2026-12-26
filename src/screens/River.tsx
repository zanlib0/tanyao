import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import type { Discard, OpponentDiscard } from '../rules';

/** As at a real table. */
export const PER_ROW = 6;

/** Someone's discards, in rows of six. */
export function River({
  discards,
  label = 'Discards',
  className = 'river',
  newest,
}: {
  discards: readonly (Discard | OpponentDiscard)[];
  label?: string;
  className?: string;
  /** The turn whose tile is marked as the newest. */
  newest?: number;
}) {
  const rows = Array.from({ length: Math.ceil(discards.length / PER_ROW) }, (_, row) =>
    discards.slice(row * PER_ROW, (row + 1) * PER_ROW),
  );
  return (
    <Roving className={className} label={label} count={discards.length}>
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
                sideways={'riichi' in discard && discard.riichi}
                newest={discard.turn === newest}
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
