/** The hand that "Scoring a hand" takes from its yaku to what each player pays. */
import { fuShares, ronPaymentFor, rounded } from './fu';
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

/** The win: its groups, its score, what it takes by Ron and how that is reached, and who pays what. */
export function scoringExample(): Pick<Win, 'winningTile' | 'groups' | 'score'> & {
  worth: number;
  worthSteps: string[];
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
  const worth = ronPaymentFor(share, seat).total;
  const times = fuShares(seat, false).fromDiscarder!;
  const show = (points: number) => points.toLocaleString('en');
  return {
    worth,
    worthSteps: [
      `${fu} fu doubled ${2 + han} times: ${show(share)}`,
      `${times} times that: ${rounded(times * share, worth, show)}`,
    ],
    winningTile,
    groups: groupTiles(score.reading, tiles, winningTile).groups,
    score,
    paid: fuWin({ fu, han, seat, won: 'self-draw' }, 0),
  };
}
