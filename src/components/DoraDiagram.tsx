import { useState } from 'react';
import type { TileKind } from '../rules';
import { DoraOrder } from './DoraOrder';

/** What to choose from, each with the first tile of its order. */
const ORDERS: readonly { readonly name: string; readonly first: TileKind }[] = [
  { name: 'Characters', first: '1m' },
  { name: 'Dots', first: '1p' },
  { name: 'Bamboo', first: '1s' },
  { name: 'Dragons', first: '6z' },
];

/** Any tile but a wind as the indicator, and its dora. It opens on a 9, whose dora is the 1. */
export function DoraDiagram() {
  const [{ name, first }, setOrder] = useState(ORDERS[0]!);
  return (
    <div className="dora-diagram">
      <div className="dora-diagram__choices" role="group" aria-label="Tiles">
        {ORDERS.map((order) => (
          <button
            key={order.name}
            type="button"
            className="button"
            aria-pressed={order.name === name}
            onClick={() => setOrder(order)}
          >
            {order.name}
          </button>
        ))}
      </div>
      <DoraOrder key={name} label={name} first={first} />
    </div>
  );
}
