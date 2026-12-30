import { HAN_TABLE } from '../rules';

/** One share for each range of han. With `onPick`, a row can be picked by its lowest han. */
export function HanTable({
  max = Infinity,
  picked,
  onPick,
}: {
  /** The most han a hand can have: rows above it are left out. */
  max?: number;
  picked?: number;
  onPick?: (han: number) => void;
}) {
  return (
    <table className="points">
      <thead>
        <tr>
          <th scope="col">Han</th>
          <th scope="col">Share</th>
        </tr>
      </thead>
      <tbody>
        {[...HAN_TABLE].reverse().map(([han, share], index, rows) => {
          if (han > max) return null;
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
              <td>{share.toLocaleString('en')}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Who pays how many shares on the han table. */
export function WhoPays() {
  return (
    <p>
      <strong>Tsumo</strong>: each of the other three pays one share. <strong>Ron</strong>: the discarder pays all
      three shares.
    </p>
  );
}
