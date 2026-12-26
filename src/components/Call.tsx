/**
 * The word a player says aloud at a real table, shown for a moment. It only
 * follows a move that was made, and is never in the way of the next.
 */
export function Call({ word }: { word: 'Riichi' | 'Tsumo' | 'Ron' | 'Kan' }) {
  return (
    <p className={`call call--${word.toLowerCase()}`} aria-hidden="true">
      {word}
    </p>
  );
}
