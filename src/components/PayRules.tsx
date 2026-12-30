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
        <strong>Tsumo</strong>: East pays two shares and the others one share each, four in all. When East wins, each of the three opponents pays two shares, six in all.
      </p>
      <p>
        <strong>Ron</strong>: the discarding player pays four shares. When East wins by ron, the discarding player pays six shares instead.
        {!example && ' East pays nothing extra for dealing in.'}
      </p>
      <p>Each payment (not share) is always rounded up to the next 100.</p>
      {example && (
        <p>
          So from a share of {points(SHARE)}, South gets {points(TSUMO.fromEast!)} from East and{' '}
          {points(TSUMO.each)} from each of the others by tsumo, or {points(RON.total)} by ron.
        </p>
      )}
    </>
  );
}
