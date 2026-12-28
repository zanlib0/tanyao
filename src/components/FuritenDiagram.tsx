import { useLayoutEffect, useRef, useState } from 'react';
import { useTravel } from '../motion/travel';
import { FURITEN_EXAMPLE, furitenExampleTiles, furitenExampleWins, type Tile as TileModel } from '../rules';
import { Tile } from '../tiles/Tile';
import { HandRow } from './GuidePage';
import { Piece } from './Piece';
import { Roving } from './Roving';

const START = furitenExampleTiles();

/** Tiles that go to the other row when pressed. */
function Row({ label, tiles, onPress }: { label: string; tiles: readonly TileModel[]; onPress: (tile: TileModel) => void }) {
  return (
    <>
      <span aria-hidden="true">{label}</span>
      <Roving className="group furiten-diagram__tiles" label={label} count={tiles.length}>
        {(tabIndex) =>
          tiles.map((tile, at) => (
            <Piece key={tile.id} tile={tile} tabIndex={tabIndex(at)} onPress={() => onPress(tile)} />
          ))
        }
      </Roving>
    </>
  );
}

/** A ready hand whose discards can be changed, and how each wait can then be won. It opens in furiten. */
export function FuritenDiagram() {
  const [{ discards, others }, setTiles] = useState(START);
  const root = useRef<HTMLDivElement>(null);
  const note = useTravel(root, { deal: false });

  // A tile pressed is made anew in the other row, and takes the focus with it.
  const pressed = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (pressed.current === null) return;
    root.current!
      .querySelector<HTMLElement>(`[data-piece="${pressed.current}"] .tile`)!
      .focus({ preventScroll: true });
    pressed.current = null;
  });

  const move = (tile: TileModel) => {
    note();
    pressed.current = tile.id;
    const without = (tiles: readonly TileModel[]) => tiles.filter(({ id }) => id !== tile.id);
    setTiles(
      discards.includes(tile)
        ? { discards: without(discards), others: [...others, tile] }
        : { discards: [...discards, tile], others: without(others) },
    );
  };

  return (
    <div className="furiten-diagram" ref={root}>
      <HandRow notation={FURITEN_EXAMPLE.hand} />
      <p>Press a tile to move it in or out.</p>
      <div className="furiten-diagram__rows">
        <Row label="Your discards" tiles={discards} onPress={move} />
        <Row label="Not discarded" tiles={others} onPress={move} />
      </div>
      <table className="furiten-diagram__waits">
        <thead>
          <tr>
            <th scope="col">Waits</th>
            <th scope="col">Ron</th>
            <th scope="col">Tsumo</th>
          </tr>
        </thead>
        <tbody>
          {furitenExampleWins(discards.map(({ kind }) => kind)).map(({ wait, ron, discarded, tsumo }) => (
            <tr key={wait}>
              <th scope="row">
                <Tile kind={wait} tabIndex={-1} />
              </th>
              <td>
                {ron ? (
                  'Yes'
                ) : discarded === wait ? (
                  'No: you discarded it'
                ) : (
                  <span className="furiten-diagram__why">
                    No: you discarded <Tile kind={discarded} tabIndex={-1} />
                  </span>
                )}
              </td>
              <td>{tsumo && 'Yes'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
