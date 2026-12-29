/** The hand that "Scoring a hand" takes from its yaku to what each player pays. */
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { fuWin, type PaidWin } from './payments';
import { groupTiles, type Win } from './round';
import { scoreHand } from './scoring';
import type { TileKind, Wind } from './tiles';

export const SCORING_EXAMPLE = {
  /** The thirteen tiles held, group by group, waiting on the gap. */
  hand: '234m 567p 46s 777z 22z',
  /** Drawn by the player, so won by self-draw. */
  winning: '5s',
  seat: 'south',
} as const satisfies { hand: string; winning: TileKind; seat: Wind };

/** The win: its groups, its score, and who pays what. */
export function scoringExample(): Pick<Win, 'winningTile' | 'groups' | 'score'> & { paid: PaidWin } {
  const { hand, winning, seat } = SCORING_EXAMPLE;
  const tiles = [...parseTiles(hand.replaceAll(' ', '')), winning].map((kind, id) => ({ id, kind }));
  const winningTile = tiles.at(-1)!;
  const score = scoreHand(
    { concealed: tiles.map(({ kind }) => kind) },
    winning,
    { selfDrawn: true, riichi: false, seat },
    getLevel('riichi'),
  )!;
  return {
    winningTile,
    groups: groupTiles(score.reading, tiles, winningTile).groups,
    score,
    paid: fuWin({ fu: score.fu!.total, han: score.han, seat, won: 'self-draw' }, 0),
  };
}
