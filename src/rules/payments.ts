/** Who pays a winning hand, seat by seat. The guide shows it; a round only needs the sums. */
import { basePoints, paymentFor, ronPaymentFor, worthOf, type Payment } from './fu';
import type { FuPoints } from './fuPoints';
import { hanPayment, pointsForHan } from './scoring';
import { SEATS, withCounters, type Opponent } from './tablePlay';
import type { Wind } from './tiles';

/** What each of the others pays you, and what that comes to. */
export interface PaidBy {
  readonly paid: Readonly<Record<Opponent, number>>;
  readonly total: number;
}

/** A win of yours: what the hand is worth, and what you are paid for it. */
export interface PaidWin extends PaidBy {
  readonly worth: number;
  /** By Ron only. */
  readonly discarder?: Opponent;
  /** Where East pays differently: everyone's seat. */
  readonly seats?: Readonly<Record<Opponent | 'you', Wind>>;
  /** Paid on top for the counters on the table, if there are any. */
  readonly counters?: PaidBy;
}

function paidBy(payment: Payment, discarder?: Opponent, seats?: PaidWin['seats']): PaidBy {
  const { each, fromEast = each, fromDiscarder = 0, total } = payment;
  const from = (place: Opponent) =>
    place === discarder ? fromDiscarder : seats?.[place] === 'east' ? fromEast : each;
  return { paid: { left: from('left'), across: from('across'), right: from('right') }, total };
}

/** A win on the han table: by Tsumo, or by Ron from `discarder`. */
export function hanWin(han: number, discarder?: Opponent): PaidWin {
  return { worth: pointsForHan(han), ...paidBy(hanPayment(han, discarder === undefined), discarder), discarder };
}

/** Who sits where, seen from `seat`. Play passes to the right. */
function seatsFrom(seat: Wind): Record<Opponent | 'you', Wind> {
  const after = (turns: number) => SEATS[(SEATS.indexOf(seat) + turns) % SEATS.length]!;
  return { you: seat, right: after(1), across: after(2), left: after(3) };
}

/** A win in Riichi, by Ron from the player across. */
export function fuWin({ fu, han, seat, won }: FuPoints, counters: number): PaidWin {
  const base = basePoints(fu, han, 0).points;
  const ron = won === 'ron';
  const discarder = ron ? 'across' : undefined;
  const seats = seatsFrom(seat);
  const nothing: Payment = { each: 0, total: 0, ...(ron && { fromDiscarder: 0 }) };
  return {
    worth: worthOf(base, seat),
    ...paidBy((ron ? ronPaymentFor : paymentFor)(base, seat), discarder, seats),
    discarder,
    seats,
    ...(counters > 0 && { counters: paidBy(withCounters(nothing, counters), discarder) }),
  };
}
