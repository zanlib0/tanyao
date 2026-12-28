import { drawPayments } from '../rules';

/** What a draw pays, by how many players are ready. */
export function DrawTable() {
  return (
    <table className="points points--wide">
      <thead>
        <tr>
          <th scope="col">Ready players</th>
          <th scope="col">Each gets</th>
          <th scope="col">Each other pays</th>
        </tr>
      </thead>
      <tbody>
        {[1, 2, 3].map((ready) => {
          const { gets, pays } = drawPayments(ready);
          return (
            <tr key={ready}>
              <th scope="row">{ready}</th>
              <td>{gets.toLocaleString('en')}</td>
              <td>{pays.toLocaleString('en')}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
