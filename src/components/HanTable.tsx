import { HAN_TABLE } from '../rules';

/** What each range of han makes a hand worth. With `onPick`, a row can be picked by its lowest han. */
export function HanTable({ picked, onPick }: { picked?: number; onPick?: (han: number) => void }) {
  return (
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
              <th scope="row">
                {onPick ? (
                  <button type="button" className="button" aria-pressed={han === picked} onClick={() => onPick(han)}>
                    {range}
                  </button>
                ) : (
                  range
                )}
              </th>
              <td>{points.toLocaleString('en')}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Who pays what a hand is worth on the han table. */
export function WhoPays() {
  return (
    <p>
      <strong>Ron</strong>: the discarder pays it all. <strong>Tsumo</strong>: the other three split it equally.
    </p>
  );
}
