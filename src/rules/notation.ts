import { isTileKind, type TileKind } from './tiles';

/**
 * Reads compact notation, e.g. `345p666s789s99p` or `11z567z`. Tiles come back
 * in the order written. Spaces are ignored. Throws on anything else.
 */
export function parseTiles(notation: string): TileKind[] {
  const text = notation.replace(/\s+/g, '');
  if (!/^(\d+[mpsz])*$/.test(text)) {
    throw new Error(`Not tile notation: "${notation}"`);
  }
  return (text.match(/\d+[mpsz]/g) ?? []).flatMap((group) => {
    const suit = group.slice(-1);
    return [...group.slice(0, -1)].map((digit) => {
      const kind = `${digit}${suit}`;
      if (!isTileKind(kind)) throw new Error(`No such tile "${kind}" in "${notation}"`);
      return kind;
    });
  });
}

/** The reverse of `parseTiles`, keeping the order given. */
export function formatTiles(kinds: readonly TileKind[]): string {
  return kinds
    .map((kind, i) => (kinds[i + 1]?.[1] === kind[1] ? kind[0] : kind))
    .join('');
}
