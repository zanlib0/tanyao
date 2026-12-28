import { basePoints, DEALER_EXAMPLE, paymentFor, worthOf } from '../rules';

const points = (paid: number) => paid.toLocaleString('en');
const BASE = basePoints(DEALER_EXAMPLE.fu, DEALER_EXAMPLE.han, 0).points;
const TSUMO = paymentFor(BASE, 'south');

/**
 * Who pays what a hand is worth in Riichi, where East pays and is paid more. With
 * `example`, in numbers too: for where there is no `FuPaymentDiagram` to show them.
 */
export function PayRules({ example = false }: { example?: boolean }) {
  return (
    <>
      <p>
        <strong>Ron</strong>: the discarder pays it all.
        {!example && ' East pays nothing extra for discarding.'}
      </p>
      <p>
        <strong>Tsumo</strong>: East pays half and the others a quarter each. When you are East, all three split
        it equally.{!example && ' Each payment is rounded up to the next 100.'}
      </p>
      {example && (
        <p>
          Each Tsumo payment is rounded up to the next 100. So a {points(worthOf(BASE, 'south'))} hand collects{' '}
          {points(TSUMO.total)}: {points(TSUMO.fromEast!)} from East and {points(TSUMO.each)} from each of the
          others.
        </p>
      )}
    </>
  );
}
