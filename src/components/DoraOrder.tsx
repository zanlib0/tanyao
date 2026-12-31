import { useState, type CSSProperties } from 'react';
import { doraFromIndicator, doraOrder, tileName, type TileKind } from '../rules';
import { Tile } from '../tiles/Tile';
import { Roving } from './Roving';

/**
 * Tiles in the order dora runs through them. Pressing one makes it the indicator, and a line
 * leads to its dora. It opens with none chosen.
 */
export function DoraOrder({ label, first }: { label: string; first: TileKind }) {
  const order = doraOrder(first);
  const [indicator, setIndicator] = useState<TileKind>();
  const dora = indicator && doraFromIndicator(indicator);
  const from = indicator ? order.indexOf(indicator) + 1 : 0;
  const to = dora ? order.indexOf(dora) + 1 : 0;

  return (
    <div className="dora-order" style={{ '--count': order.length } as CSSProperties}>
      <Roving className="group" label={label} count={order.length}>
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
        {dora && (
          <>
            <span
              className={`dora-order__arrow${to < from ? ' dora-order__arrow--back' : ''}`}
              style={{ gridColumn: `${Math.min(from, to)} / ${Math.max(from, to) + 1}` }}
            />
            <span className="dora-order__dora" style={{ gridColumn: to }}>
              Dora
            </span>
          </>
        )}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {indicator && dora && `Indicator ${tileName(indicator)}, dora ${tileName(dora)}`}
      </p>
    </div>
  );
}
