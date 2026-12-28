import { HAN_TABLE } from '../rules';

/** What each range of han makes a hand worth, then who pays it. */
export function HanTable() {
  return (
    <>
      <table className="points">
        <thead>
          <tr>
            <th scope="col">Han</th>
            <th scope="col">Worth</th>
          </tr>
        </thead>
        <tbody>
          {[...HAN_TABLE].reverse().map(([han, points], index, rows) => {
            const next = rows[index + 1]?.[0];
            const range = !next ? `${han}+` : next - han > 1 ? `${han}–${next - 1}` : `${han}`;
            return (
              <tr key={han}>
                <th scope="row">{range}</th>
                <td>{points.toLocaleString('en')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        <strong>Ron</strong>: the discarder pays it all.
      </p>
      <p>
        <strong>Tsumo</strong>: the other three split it equally.
      </p>
    </>
  );
}
