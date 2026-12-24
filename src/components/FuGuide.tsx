import { basePoints, LIMITS, paymentFor } from '../rules';

/** What adds fu, in the order the result lists it. */
const LINES: readonly (readonly [what: string, fu: string])[] = [
  ['Any winning hand', '20'],
  ['You drew the winning tile yourself', '+2'],
  ['Triplet of 2 to 8', '+4'],
  ['Triplet of 1s, 9s, winds or dragons', '+8'],
  ['Closed Kan of 2 to 8', '+16'],
  ['Closed Kan of 1s, 9s, winds or dragons', '+32'],
  ['Pair of dragons, your seat wind or the round wind', '+2'],
  ['Pair of a wind that is both seat and round', '+4'],
  ['Closed wait: the middle of a sequence', '+2'],
  ['Edge wait: a 3 onto 1-2, or a 7 onto 8-9', '+2'],
  ['Single wait: the tile that completes the pair', '+2'],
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
          <th scope="col">You are East</th>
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
        <p>
          Han say which yaku you made. Fu measure how hard the shape was. Add these up, then round
          up to the next 10. Sequences add nothing.
        </p>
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
        <p>
          Two exceptions: Pinfu drawn yourself is a flat 20, and Seven Pairs is a flat 25, never
          rounded.
        </p>
      </section>
      <section>
        <h3>Points</h3>
        <p>
          Up to 4 han, double the fu twice, then once more for each han. That gives the base points,
          which stop at 2000. East pays twice the base and the others pay it once; if you are East,
          everyone pays twice. Each payment is rounded up to the next 100.
        </p>
        <Payments label="Common hands" rows={counted} />
        <p>From 5 han the base is fixed, and fu no longer matter.</p>
        <Payments label="Limits" rows={limits} />
      </section>
    </>
  );
}
