/** Who pays a winning hand, seat by seat. The guide shows it; a round only needs the sums. */
import type { Payment } from './fu';
import { hanPayment, pointsForHan } from './scoring';
import type { Opponent } from './tablePlay';

/** A win of yours: what the hand is worth, and what each of the others pays you for it. */
export interface PaidWin {
  readonly worth: number;
  readonly paid: Readonly<Record<Opponent, number>>;
  readonly total: number;
  /** By Ron only. */
  readonly discarder?: Opponent;
}

/** A win on the han table: by Tsumo, or by Ron from `discarder`. */
export function hanWin(han: number, discarder?: Opponent): PaidWin {
  const { each, fromDiscarder = 0, total }: Payment = hanPayment(han, discarder === undefined);
  const from = (place: Opponent) => (place === discarder ? fromDiscarder : each);
  return {
    worth: pointsForHan(han),
    paid: { left: from('left'), across: from('across'), right: from('right') },
    total,
    discarder,
  };
}
