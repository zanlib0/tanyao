import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import { stepTarget } from '../game/order';
import { useDrag } from '../motion/drag';
import { tileName, type Tile } from '../rules';

const STEPS: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * The hand, in the player's own order, with the drawn tile kept apart until it
 * is placed. Pressing a tile discards it; dragging it, or Shift with the arrow
 * keys, moves it.
 */
export function Hand({
  hand,
  drawn,
  order,
  locked,
  best,
  onDiscard,
  onArrange,
}: {
  hand: readonly Tile[];
  drawn: Tile | null;
  /** The ids of the tiles placed in the hand, left to right. */
  order: readonly number[];
  /** After Riichi: only the drawn tile can go, and the rest are dimmed. */
  locked: boolean;
  /** The tiles that would have been better to discard, for a while after. */
  best: { readonly ids: readonly number[]; readonly leaving: boolean } | null;
  onDiscard: (tile: Tile) => void;
  /** Moves a tile to a position in the hand; null leaves the order as it is. */
  onArrange: (id: number, to: number | null, say?: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** Where to put focus back after a discard made from the keyboard. */
  const refocus = useRef<number | null>(null);
  /** The tile moved from the keyboard, which keeps the focus. */
  const moved = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  useLayoutEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const tiles = root.current!.querySelectorAll<HTMLElement>('button.tile');
    tiles[Math.min(at, tiles.length - 1)]?.focus();
  }, [hand, drawn]);

  useLayoutEffect(() => {
    const id = moved.current;
    if (id === null) return;
    moved.current = null;
    const tile = root.current!.querySelector<HTMLElement>(`[data-piece="${id}"] button`);
    // Afresh, so a name floating over it is placed again.
    tile?.blur();
    tile?.focus();
  }, [order]);

  /** Whether a press has begun on this hand, and not on the screen before it. */
  const pressedHere = useRef(false);
  const press = (event: MouseEvent) => {
    // A double press on "Play again" must not throw a tile out of the new hand.
    if (event.detail > 1 && !pressedHere.current) {
      event.stopPropagation();
      return;
    }
    pressedHere.current = true;
    // A click with no pointer behind it came from the keyboard.
    if (event.detail !== 0) return;
    const tiles = [...root.current!.querySelectorAll('button.tile')];
    refocus.current = tiles.indexOf((event.target as HTMLElement).closest('button.tile')!);
  };

  const drag = useDrag(root, {
    onStart: () => {
      pressedHere.current = true;
      setDragging(true);
    },
    onDrop: (id, to) => {
      setDragging(false);
      onArrange(id, to);
    },
  });

  const all = drawn ? [...hand, drawn] : hand;
  const placed = order.map((id) => all.find((tile) => tile.id === id)!);
  const apart = drawn && !order.includes(drawn.id) ? drawn : null;

  const step = (event: KeyboardEvent) => {
    const by = STEPS[event.key];
    if (!by || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const piece = (event.target as HTMLElement).closest<HTMLElement>('[data-piece]');
    if (!piece) return;
    // Not a walk along the hand as well.
    event.preventDefault();
    event.stopPropagation();
    const id = Number(piece.dataset.piece);
    const to = stepTarget(order, id, by);
    if (to === null) return;
    const length = order.includes(id) ? order.length : order.length + 1;
    const { kind } = all.find((tile) => tile.id === id)!;
    moved.current = id;
    onArrange(id, to, `${tileName(kind)}, position ${to + 1} of ${length}`);
  };

  const piece = (tile: Tile, tabIndex: number) => (
    <Piece
      key={tile.id}
      tile={tile}
      drawn={tile.id === drawn?.id}
      mark={best?.ids.includes(tile.id) ? (best.leaving ? 'leaving' : 'best') : undefined}
      hushed={dragging}
      shortcuts="Shift+ArrowLeft Shift+ArrowRight"
      tabIndex={tabIndex}
      onPress={() => onDiscard(tile)}
    />
  );

  const count = all.length;
  return (
    <div ref={root} onClickCapture={press} onPointerDown={drag} onKeyDownCapture={step}>
      <Roving className={locked ? 'hand hand--locked' : 'hand'} label="Your hand" count={count} start={count - 1}>
        {(tabIndex) => (
          <>
            <div className="hand__held" style={{ '--held': hand.length } as React.CSSProperties}>
              {placed.map((tile, index) => piece(tile, tabIndex(index)))}
            </div>
            <div className="hand__drawn" style={{ '--held': hand.length } as React.CSSProperties}>
              {apart && piece(apart, tabIndex(placed.length))}
            </div>
          </>
        )}
      </Roving>
    </div>
  );
}
