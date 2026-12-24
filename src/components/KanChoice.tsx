import { useEffect, useRef } from 'react';
import { tileName, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';

/**
 * Which of several possible Kans to declare. Stands where the calls were. Each
 * choice is a tile, so it names itself the way any other tile does.
 */
export function KanChoice({
  kinds,
  showNames,
  onChoose,
  onCancel,
}: {
  kinds: readonly TileKind[];
  showNames: boolean;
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
      <span className="actions__ask" aria-hidden="true">
        Kan of
      </span>
      {kinds.map((kind) => (
        <span className="kan-choice" key={kind}>
          <Tile
            kind={kind}
            label={`Kan of ${tileName(kind)}`}
            showName={showNames}
            onPress={() => onChoose(kind)}
          />
        </span>
      ))}
      <button type="button" className="button button--quiet" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
