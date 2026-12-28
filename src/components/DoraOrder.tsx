import { useState, type CSSProperties } from 'react';
import { doraFromIndicator, doraOrder, tileName, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import { Roving } from './Roving';

/**
 * Tiles in the order dora runs through them. Pressing one makes it the indicator, and a line
 * leads to its dora. It opens on the last tile, whose dora is the first.
 */
export function DoraOrder({ label, first }: { label: string; first: TileKind }) {
  const order = doraOrder(first);
  const [indicator, setIndicator] = useState(order.at(-1)!);
  const dora = doraFromIndicator(indicator);
  const from = order.indexOf(indicator) + 1;
  const to = order.indexOf(dora) + 1;

  return (
    <div className="dora-order" style={{ '--count': order.length } as CSSProperties}>
      <Roving className="group" label={label} count={order.length} start={order.length - 1}>
        {(tabIndex) =>
          order.map((kind, at) => (
            <Tile
              key={kind}
              kind={kind}
              selected={kind === indicator}
              tabIndex={tabIndex(at)}
              onPress={() => setIndicator(kind)}
            />
          ))
        }
      </Roving>
      <div className="dora-order__marks" aria-hidden="true">
        <span
          className={`dora-order__arrow${to < from ? ' dora-order__arrow--back' : ''}`}
          style={{ gridColumn: `${Math.min(from, to)} / ${Math.max(from, to) + 1}` }}
        />
        <span className="dora-order__dora" style={{ gridColumn: to }}>
          Dora
        </span>
      </div>
      <p className="visually-hidden" aria-live="polite">
        Indicator {tileName(indicator)}, dora {tileName(dora)}
      </p>
    </div>
  );
}
