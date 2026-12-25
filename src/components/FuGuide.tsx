import { basePoints, LIMITS, paymentFor } from '../rules';

/** What adds fu, in the order the result lists it. */
const LINES: readonly (readonly [what: string, fu: string])[] = [
  ['Base', '20'],
  ['Self-draw', '2'],
  ['Triplet, 2 to 8', '4'],
  ['Triplet, 1, 9 or honour', '8'],
  ['Closed Kan, 2 to 8', '16'],
  ['Closed Kan, 1, 9 or honour', '32'],
  ['Dragon, seat or round pair', '2'],
  ['Seat and round pair', '4'],
  ['Closed, edge or single wait', '2'],
  ['Pinfu self-draw, in all', '20'],
  ['Seven Pairs, in all', '25'],
];

/** `from East / from each other`, and what each pays when you are East. */
function paid(base: number) {
  const other = paymentFor(base, 'south');
  return { other: `${other.fromEast} / ${other.each}`, east: paymentFor(base, 'east').each };
}

function Payments({ label, rows }: { label: string; rows: readonly [string, number][] }) {
  return (
    <table className="points points--wide">
      <thead>
        <tr>
          <th scope="col">{label}</th>
          <th scope="col">East / others</th>
          <th scope="col">As East</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, base]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{paid(base).other}</td>
            <td>{paid(base).east}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Level 5: counting fu, and what fu and han pay. */
export function FuGuide() {
  const counted = [30, 40].flatMap((fu) =>
    [1, 2, 3, 4].map((han): [string, number] => [
      `${fu} fu, ${han} han`,
      basePoints(fu, han, 0).points,
    ]),
  );
  const limits = [...LIMITS].reverse().map((entry, index, all): [string, number] => {
    const next = all[index + 1]?.han;
    const range = !next ? `${entry.han}+` : next - entry.han > 1 ? `${entry.han}–${next - 1}` : `${entry.han}`;
    const name = entry.limit === 'yakuman' ? 'Yakuman' : entry.limit.replace(/^./, (c) => c.toUpperCase());
    return [`${name}, ${range} han`, entry.points];
  });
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
        <p>Round up to the next 10, except Seven Pairs.</p>
      </section>
      <section>
        <h3>Points</h3>
        <p>Double the fu twice, then once per han, up to 2000.</p>
        <Payments label="Hand" rows={counted} />
        <Payments label="Limit" rows={limits} />
      </section>
    </>
  );
}
