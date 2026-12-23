import { rankOf, suitOf, type TileKind } from '../rules';

const files = import.meta.glob<string>('./art/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

const SUIT_FILES = { m: 'Man', p: 'Pin', s: 'Sou' } as const;
const HONOUR_FILES = ['Ton', 'Nan', 'Shaa', 'Pei', 'Haku', 'Hatsu', 'Chun'];

/** URL of the face art for a tile. */
export function tileArt(kind: TileKind): string {
  const suit = suitOf(kind);
  const name = suit === 'z' ? HONOUR_FILES[rankOf(kind) - 1] : `${SUIT_FILES[suit]}${rankOf(kind)}`;
  const url = files[`./art/${name}.svg`];
  if (!url) throw new Error(`No art for ${kind}`);
  return url;
}
