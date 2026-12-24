import { useEffect, useRef } from 'react';
import { tileName, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/** Which of several possible Kans to declare. Stands where the calls were. */
export function KanChoice({
  kinds,
  onChoose,
  onCancel,
}: {
  kinds: readonly TileKind[];
  onChoose: (kind: TileKind) => void;
  onCancel: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current!.querySelector('button')!.focus(), []);

  return (
    <div
      ref={root}
      className="actions actions--choose"
      role="group"
      aria-label="Which Kan?"
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      {kinds.map((kind) => (
        <button
          type="button"
          className="button kan-choice"
          key={kind}
          aria-label={`Kan of ${tileName(kind)}`}
          onClick={() => onChoose(kind)}
        >
          <span aria-hidden="true" inert>
            <Tile kind={kind} tabIndex={-1} />
          </span>
          {tileName(kind)}
        </button>
      ))}
      <button type="button" className="button button--quiet" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
