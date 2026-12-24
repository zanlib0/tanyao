import {
  isDragon,
  isTerminal,
  isWind,
  type Tile as TileModel,
  type Win,
} from '../rules';
import { Tile } from '../tiles/Tile';
import { kanFaceDown } from './Kans';
import { Piece } from './Piece';
import { Roving } from './Roving';

export type Grouped = Pick<Win, 'winningTile' | 'groups' | 'score'>;

const GROUP_NAMES = { sequence: 'Sequence', triplet: 'Triplet', kan: 'Kan' } as const;

function groupName(win: Grouped, index: number): string {
  const { reading } = win.score;
  if (reading.shape !== 'standard') return win.groups[index]!.length === 2 ? 'Pair' : '';
  const meld = reading.melds[index];
  return meld ? GROUP_NAMES[meld.type] : 'Pair';
}

/**
 * Thirteen single tiles and a pair would only be scattered, so they are laid out
 * by family: terminals, winds, dragons.
 */
function orphanFamilies(win: Grouped) {
  const tiles = win.groups.flat();
  const doubled = win.score.reading.shape === 'thirteen-orphans' ? win.score.reading.pair : null;
  return (
    [
      ['Terminals', tiles.filter((tile) => isTerminal(tile.kind))],
      ['Winds', tiles.filter((tile) => isWind(tile.kind))],
      ['Dragons', tiles.filter((tile) => isDragon(tile.kind))],
    ] as const
  ).map(([name, family]) => ({
    tiles: family,
    label: family.some((tile) => tile.kind === doubled) ? `${name}, with the pair` : name,
  }));
}

/** A complete hand, come apart into its groups. */
export function GroupedHand({
  win,
  label,
  showNames,
  still = false,
}: {
  win: Grouped;
  label: string;
  showNames: boolean;
  /** A picture of a hand past, whose tiles do not travel. */
  still?: boolean;
}) {
  const { reading } = win.score;
  const orphans = reading.shape === 'thirteen-orphans';
  const laid = orphans
    ? orphanFamilies(win)
    : win.groups.map((group, index) => ({ tiles: group, label: groupName(win, index) }));
  const tiles = laid.flatMap((group) => group.tiles);
  const kans = reading.shape === 'standard' ? reading.melds.filter((m) => m.type === 'kan') : [];
  const show = (tile: TileModel, faceDown: boolean, tabIndex: number) => {
    const props = { drawn: tile.id === win.winningTile.id, showName: showNames, tabIndex };
    return still ? (
      <Tile key={tile.id} kind={faceDown ? undefined : tile.kind} faceDown={faceDown} {...props} />
    ) : (
      <Piece key={tile.id} tile={tile} faceDown={faceDown} {...props} />
    );
  };
  return (
    <Roving
      className={['reveal', kans.length > 2 && 'reveal--kans', orphans && 'reveal--orphans']
        .filter(Boolean)
        .join(' ')}
      label={label}
      count={tiles.length}
    >
      {(tabIndex) => {
        const groups = laid.map(({ tiles: group, label }, index) => (
          <div className="reveal__group" key={index} data-group={index}>
            <div className="group">
              {group.map((tile, at) =>
                show(
                  tile,
                  !orphans && group.length === 4 && kanFaceDown(at),
                  tabIndex(tiles.indexOf(tile)),
                ),
              )}
            </div>
            <span className="reveal__label">{label}</span>
          </div>
        ));
        // Four groups of four are laid two to a line, the pair ending the second.
        if (kans.length > 2) {
          return [
            <div className="reveal__tail" key="head">
              {groups.slice(0, 2)}
            </div>,
            <div className="reveal__tail" key="tail">
              {groups.slice(2)}
            </div>,
          ];
        }
        // In a long hand the pair wraps with the last meld, never on its own.
        if (reading.shape !== 'standard' || reading.melds.length < 4) return groups;
        return [
          ...groups.slice(0, -2),
          <div className="reveal__tail" key="tail">
            {groups.slice(-2)}
          </div>,
        ];
      }}
    </Roving>
  );
}
