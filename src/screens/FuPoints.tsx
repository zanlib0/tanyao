import {
  CHART_FU,
  CHART_HAN,
  CHART_LIMITS,
  chartPlace,
  dealFuPoints,
  explainPayment,
  GUIDE_SELF_DRAW,
  hanRange,
  paidFor,
  ronPoints,
  scoreOfPoints,
  windName,
  type ChartPlace,
  type FuPoints as Hand,
  type Paid,
} from '../rules';
import { TypedRound } from './TypedRound';

/** What a Ron pays. The place of a payment is marked after a miss. */
function Chart({
  east = false,
  rows,
  place,
}: {
  east?: boolean;
  /** By fu, or the rows from 5 han, where fu do not count. */
  rows: 'fu' | 'limits';
  place?: ChartPlace;
}) {
  const seat = east ? 'east' : 'south';
  const cell = (han: number, fu: number | null) => {
    const here = place?.han === han && place.fu === fu;
    return (
      <td key={fu} aria-current={here || undefined}>
        {ronPoints(fu ?? 0, han, seat)}
      </td>
    );
  };
  return (
    <table className="pay-chart">
      <caption>{east ? 'Ron, as East' : 'Ron, not East'}</caption>
      {rows === 'fu' && (
        <thead>
          <tr>
            <td />
            {CHART_FU.map((fu) => (
              <th key={fu} scope="col">
                {fu} fu
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows === 'fu'
          ? CHART_HAN.map((han) => (
              <tr key={han}>
                <th scope="row">{han} han</th>
                {CHART_FU.map((fu) => cell(han, fu))}
              </tr>
            ))
          : CHART_LIMITS.map((han) => (
              <tr key={han}>
                <th scope="row">{hanRange(han)} han</th>
                {cell(han, null)}
              </tr>
            ))}
      </tbody>
    </table>
  );
}

/** How fu and han become a payment, before a round and again after one. */
export function PointsGuide() {
  const { fu, han } = GUIDE_SELF_DRAW;
  const [fromEast, others] = paidFor(GUIDE_SELF_DRAW);
  return (
    <ol className="fu-guide">
      <li>
        <h2>1. Memorise the top row</h2>
        <p>Each han roughly doubles it, up to {ronPoints(0, CHART_LIMITS[0]!, 'south')}.</p>
        <Chart rows="fu" />
      </li>
      <li>
        <h2>2. Halving the fu costs one han</h2>
        <p>20 fu with 3 han pays like 40 with 2.</p>
        <p>25 fu with 3 han pays like 50 with 2.</p>
      </li>
      <li>
        <h2>3. From 5 han, ignore the fu</h2>
        <Chart rows="limits" />
      </li>
      <li>
        <h2>4. A self-draw splits it</h2>
        <p>East pays half, the others a quarter each, rounded up to the next 100.</p>
        <p>
          {fu} fu with {han} han is {ronPoints(fu, han, 'south')}: East pays {fromEast!.points}, the others{' '}
          {others!.points} each.
        </p>
      </li>
      <li>
        <h2>5. As East, you are paid more</h2>
        <p>A Ron pays about 1.5 times as much, with a chart of its own.</p>
        <p>On a self-draw everyone pays the East half, from the charts for not East.</p>
        <div className="points-guide__charts">
          <Chart east rows="fu" />
          <Chart east rows="limits" />
        </div>
      </li>
    </ol>
  );
}

const LABELS: Record<Paid['payer'], string> = {
  discarder: 'Discarder pays',
  each: 'Each pays',
  east: 'East pays',
  others: 'Others each',
};

/** What is paid, with the amounts that were wrong. */
function Correction({ hand, wrong }: { hand: Hand; wrong: readonly string[] }) {
  const paid = paidFor(hand);
  if (paid.length === 1) return `${paid[0]!.points}, not ${wrong[0]}`;
  return paid.map(({ payer, points }, index) => (
    <p key={payer}>
      {payer === 'east' ? 'East ' : 'Others '}
      {points}
      {wrong[index] !== String(points) && `, not ${wrong[index]}`}
    </p>
  ));
}

function Working({ hand }: { hand: Hand }) {
  const place = chartPlace(hand);
  return (
    <div className="points-working">
      <Chart east={place.east} rows={place.fu === null ? 'limits' : 'fu'} place={place} />
      {place.steps.length > 0 && (
        <ul aria-label="From the chart">
          {place.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}
      <section>
        <h2>Calculation</h2>
        <ol>
          {explainPayment(scoreOfPoints(hand), hand.seat).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** A round of fu and han, whose payment is typed. */
export function FuPoints({ title, onDone, onLeave }: { title: string; onDone: () => void; onLeave: () => void }) {
  return (
    <TypedRound
      title={title}
      deal={dealFuPoints}
      digits={5}
      answersTo={(hand) => paidFor(hand).map(({ payer, points }) => ({ label: LABELS[payer], value: points }))}
      show={({ fu, han, seat, won }) => (
        // The focus stays in the field, so the next question is read out.
        <div className="points-asked" role="group" aria-label="Hand" aria-live="polite">
          <p className="points-asked__worth">
            {fu} fu, {han} han
          </p>
          <p>
            {windName(seat)}, {won === 'ron' ? 'Ron' : 'self-draw'}
          </p>
        </div>
      )}
      correct={(hand, wrong) => <Correction hand={hand} wrong={wrong} />}
      explain={(hand) => <Working hand={hand} />}
      onDone={onDone}
      onLeave={onLeave}
    />
  );
}
