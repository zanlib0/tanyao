import { hanRange, LIMITS } from '../rules';
import { PayRules } from './PayRules';

/** What adds fu, in the order the result lists it. */
const LINES: readonly (readonly [what: string, fu: string])[] = [
  ['Base', '20'],
  ['Tsumo', '2'],
  ['Closed ron', '10'],
  ['Triplet, 2 to 8', '4'],
  ['Triplet, 1, 9 or honour', '8'],
  ['Triplet, open or completed by ron', 'half'],
  ['Closed Kan, 2 to 8', '16'],
  ['Closed Kan, 1, 9 or honour', '32'],
  ['Open or added Kan', 'half'],
  ['Dragon, seat or prevalent pair', '2'],
  ['Seat and prevalent pair', '4'],
  ['Gap, edge or single wait', '2'],
  ['Pinfu tsumo, in all', '20'],
  ['Pinfu ron, in all', '30'],
  ['Open ron with only the base, in all', '30'],
  ['Seven Pairs, in all', '25'],
];

/** Counting fu, what share fu and han make, then who pays how many. */
export function FuGuide() {
  return (
    <>
      <section>
        <h3>Fu</h3>
        <table className="points points--wide">
          <tbody>
            {LINES.map(([what, fu]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{fu}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>Round up to the next 10, except Seven Pairs. Only Pinfu tsumo can be 20; every other standard hand is at least 30.</p>
      </section>
      <section>
        <h3>Points</h3>
        <p>One share: up to 4 han, double the fu twice, then once per han, up to 2,000.</p>
        <p>From 5 han, ignore the fu:</p>
        <table className="points points--wide">
          <thead>
            <tr>
              <th scope="col">Limit</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {[...LIMITS].reverse().map(({ limit, han, points }) => (
              <tr key={limit}>
                <th scope="row">
                  {limit.replace(/^./, (c) => c.toUpperCase())}, {hanRange(han)} han
                </th>
                <td>{points.toLocaleString('en')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <PayRules example />
      </section>
    </>
  );
}
