/** The hand that "Scoring a hand" takes from its yaku to what each player pays. */
import { fuShares, ronPaymentFor, rounded, shareCount, withComma } from './fu';
import { shareMethod, type MethodStep } from './fuPoints';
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

/** The win: its groups, its score, the steps from its fu and han to who pays what, and the same by Ron. */
export function scoringExample(): Pick<Win, 'winningTile' | 'groups' | 'score'> & {
  steps: MethodStep[];
  byRon: string;
  paid: PaidWin;
} {
  const { hand, winning, seat } = SCORING_EXAMPLE;
  const tiles = [...parseTiles(hand.replaceAll(' ', '')), winning].map((kind, id) => ({ id, kind }));
  const winningTile = tiles.at(-1)!;
  const score = scoreHand(
    { concealed: tiles.map(({ kind }) => kind) },
    winning,
    { selfDrawn: true, riichi: false, seat },
    getLevel('riichi'),
  )!;
  const { share, han } = score;
  const fu = score.fu!.total;
  const times = fuShares(seat, false).fromDiscarder!;
  const won = { fu, han, seat, won: 'self-draw' } as const;
  return {
    steps: shareMethod(won),
    byRon: `${shareCount(times)}: ${rounded(times * share, ronPaymentFor(share, seat).total, withComma)}`,
    winningTile,
    groups: groupTiles(score.reading, tiles, winningTile).groups,
    score,
    paid: fuWin(won, 0),
  };
}
