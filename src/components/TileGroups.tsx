import { parseTiles } from '../rules';
import { Tile } from '../tiles/Tile';
import { kanFaceDown } from './Kans';

/** An illustration: tiles from notation, with a gap at each space. Four alike are a Kan. */
export function TileGroups({ notation, showNames }: { notation: string; showNames: boolean }) {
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
                  showName={showNames}
                  tabIndex={index + at === 0 ? 0 : -1}
                />
              );
            })}
          </span>
        );
      })}
    </span>
  );
}
