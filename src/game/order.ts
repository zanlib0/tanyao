/**
 * The order the player keeps their hand in, as tile ids. It is only how the
 * tiles are shown: the round sorts its own copy and knows nothing of this.
 *
 * The order holds the tiles of the hand. The drawn tile is in it only once the
 * player has placed it; until then it is shown apart.
 */

/**
 * The order after a move of play. Tiles that have left are dropped and the rest
 * stay as they were. A tile still held but never placed (the drawn tile kept
 * through a discard or a Kan) joins at the right-hand end.
 */
export function reconcile(
  order: readonly number[],
  hand: readonly number[],
  drawn: number | null,
): number[] {
  const held = new Set(drawn === null ? hand : [...hand, drawn]);
  const kept = order.filter((id) => held.has(id));
  const placed = new Set(kept);
  return [...kept, ...hand.filter((id) => !placed.has(id))];
}

/** Whether something remembered is an order of exactly these tiles. */
export function isOrderOf(
  order: unknown,
  hand: readonly number[],
  drawn: number | null,
): order is number[] {
  if (!Array.isArray(order) || new Set(order).size !== order.length) return false;
  const placed = drawn !== null && order.includes(drawn);
  return (
    order.length === hand.length + (placed ? 1 : 0) && hand.every((id) => order.includes(id))
  );
}

/** The order with a tile at position `to`. A tile not yet in the order is placed there. */
export function moveTo(order: readonly number[], id: number, to: number): number[] {
  const rest = order.filter((other) => other !== id);
  const at = Math.max(0, Math.min(to, rest.length));
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

/**
 * Where one step left (-1) or right (1) takes a tile, or null if it cannot go
 * that way. The drawn tile standing apart can only step left, to the right-hand
 * end of the hand.
 */
export function stepTarget(order: readonly number[], id: number, step: -1 | 1): number | null {
  const at = order.indexOf(id);
  if (at < 0) return step < 0 ? order.length : null;
  const to = at + step;
  return to >= 0 && to < order.length ? to : null;
}
