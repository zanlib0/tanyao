import { Fragment } from 'react';
import { capital, LIMIT_STEPS, withComma } from '../rules';

/** The limits by han, each with its name and share. */
export function LimitsTable() {
  return (
    <table className="limits" aria-label="Limits">
      <thead>
        <tr>
          <th scope="col">Han</th>
          <th scope="col">Name</th>
          <th scope="col">Share</th>
        </tr>
      </thead>
      <tbody>
        {LIMIT_STEPS.map(({ limit, share, han }) => (
          <tr key={limit}>
            <th scope="row">
              <span className="limits__han">
                {han.map((each, index) => (
                  <Fragment key={each}>
                    {index > 0 && <span className="visually-hidden">, </span>}
                    <span>{each}</span>
                  </Fragment>
                ))}
              </span>
            </th>
            <td>{capital(limit)}</td>
            <td>{withComma(share)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
