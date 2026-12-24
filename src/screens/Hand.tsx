import { useLayoutEffect, useRef, type MouseEvent } from 'react';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import type { Tile } from '../rules';

/** The hand, sorted, with the drawn tile kept apart. Pressing a tile discards it. */
export function Hand({
  hand,
  drawn,
  showNames,
  onDiscard,
}: {
  hand: readonly Tile[];
  drawn: Tile | null;
  showNames: boolean;
  onDiscard: (tile: Tile) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** Where to put focus back after a discard made from the keyboard. */
  const refocus = useRef<number | null>(null);

  useLayoutEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const tiles = root.current!.querySelectorAll<HTMLElement>('button.tile');
    tiles[Math.min(at, tiles.length - 1)]?.focus();
  }, [hand, drawn]);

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

  const count = hand.length + (drawn ? 1 : 0);
  return (
    <div ref={root} onClickCapture={press}>
      <Roving className="hand" label="Your hand" count={count} start={count - 1}>
        {(tabIndex) => (
          <>
            <div className="hand__held">
              {hand.map((tile, index) => (
                <Piece
                  key={tile.id}
                  tile={tile}
                  showName={showNames}
                  tabIndex={tabIndex(index)}
                  onPress={() => onDiscard(tile)}
                />
              ))}
            </div>
            <div className="hand__drawn">
              {drawn && (
                <Piece
                  key={drawn.id}
                  tile={drawn}
                  drawn
                  showName={showNames}
                  tabIndex={tabIndex(hand.length)}
                  onPress={() => onDiscard(drawn)}
                />
              )}
            </div>
          </>
        )}
      </Roving>
    </div>
  );
}
