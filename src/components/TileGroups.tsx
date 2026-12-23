import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';

/** An illustration: tiles from notation, with a gap at each space. */
export function TileGroups({ notation, showNames }: { notation: string; showNames: boolean }) {
  return (
    <span className="groups">
      {notation.split(' ').map((group, index) => (
        <span className="group" key={index}>
          {parseTiles(group).map((kind, at) => (
            <Tile key={at} kind={kind} showName={showNames} tabIndex={index + at === 0 ? 0 : -1} />
          ))}
        </span>
      ))}
    </span>
  );
}
