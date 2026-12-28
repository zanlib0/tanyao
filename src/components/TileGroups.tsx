import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';
import { kanFaceDown } from './Kans';

/** An illustration: tiles from notation, with a gap at each space. Four alike are a Kan. */
export function TileGroups({
  notation,
  still = false,
}: {
  notation: string;
  /** No stop for the Tab key, as on a page to read. */
  still?: boolean;
}) {
  return (
    <span className="groups">
      {notation.split(' ').map((group, index) => {
        const kinds = parseTiles(group);
        const kan = kinds.length === 4 && new Set(kinds).size === 1;
        return (
          <span className="group" key={index}>
            {kinds.map((kind, at) => {
              const down = kan && kanFaceDown(at);
              return (
                <Tile
                  key={at}
                  kind={down ? undefined : kind}
                  faceDown={down}
                  tabIndex={index + at === 0 && !still ? 0 : -1}
                />
              );
            })}
          </span>
        );
      })}
    </span>
  );
}
