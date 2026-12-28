import { HAN_TABLE } from '../rules';

/** What each range of han is worth. */
export function HanTable({ points: heading }: { points: string }) {
  return (
    <table className="points">
      <thead>
        <tr>
          <th scope="col">Han</th>
          <th scope="col">{heading}</th>
        </tr>
      </thead>
      <tbody>
        {[...HAN_TABLE].reverse().map(([han, points], index, rows) => {
          const next = rows[index + 1]?.[0];
          const range = !next ? `${han}+` : next - han > 1 ? `${han}–${next - 1}` : `${han}`;
          return (
            <tr key={han}>
              <th scope="row">{range}</th>
              <td>{points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
