import { basePoints, DEALER_EXAMPLE, paymentFor, ronPaymentFor } from '../rules';

const points = (paid: number) => paid.toLocaleString('en');
const SHARE = basePoints(DEALER_EXAMPLE.fu, DEALER_EXAMPLE.han, 0).points;
const TSUMO = paymentFor(SHARE, 'south');
const RON = ronPaymentFor(SHARE, 'south');

/**
 * Who pays how many shares in Riichi, where East counts double. With `example`,
 * in numbers too: for where there is no `FuPaymentDiagram` to show them.
 */
export function PayRules({ example = false }: { example?: boolean }) {
  return (
    <>
      <p>
        <strong>Tsumo</strong>: East pays two shares and the others one each, four in all. When East wins, each of
        the three pays two, six in all.
      </p>
      <p>
        <strong>Ron</strong>: the discarder pays all of them, four or six.
        {!example && ' East pays nothing extra for discarding.'}
      </p>
      <p>Each payment is rounded up to the next 100. The share itself is not.</p>
      {example && (
        <p>
          So from a share of {points(SHARE)}, South gets {points(TSUMO.fromEast!)} from East and{' '}
          {points(TSUMO.each)} from each of the others by Tsumo, or {points(RON.total)} by Ron.
        </p>
      )}
    </>
  );
}
