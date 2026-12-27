import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import { countFuHand, dealFuHands, ROUND_WIND, windName, type FuHand } from '../rules';
import { TypedRound } from './TypedRound';

/** The hand as it was won: sorted and not split, with the winning tile apart. */
function OpenHand({ hand: { concealed, winning, kans } }: { hand: FuHand }) {
  return (
    <Roving className="fu-hand__tiles" label="Winning hand" count={concealed.length + 1 + kans.length * 4}>
      {(tabIndex) => (
        <>
          {concealed.map((tile, index) => (
            <Piece key={tile.id} tile={tile} tabIndex={tabIndex(index)} />
          ))}
          <span className="fu-hand__winning">
            <Piece tile={winning} winning tabIndex={tabIndex(concealed.length)} />
          </span>
          <Kans kans={kans} tabIndex={(index) => tabIndex(concealed.length + 1 + index)} />
        </>
      )}
    </Roving>
  );
}

/** How the hand adds up, part by part. */
function Working({ hand }: { hand: FuHand }) {
  const { lines, sum, total } = countFuHand(hand)!;
  return (
    <table className="yaku fu fu-working" aria-label="Fu">
      <tbody>
        {lines.map(({ fu, reason, details }, index) => (
          <tr key={index} data-nothing={fu === 0 || undefined}>
            <th scope="row">
              {reason}
              {details.map((detail) => (
                <span className="fu-working__detail" key={detail}>
                  {' '}
                  {detail}
                </span>
              ))}
            </th>
            <td>{fu}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">{total === sum ? 'Total' : `${sum}, rounded up`}</th>
          <td>{total} fu</td>
        </tr>
      </tfoot>
    </table>
  );
}

/** A round of whole hands, whose total is typed. */
export function FuHands({ onDone, onLeave }: { onDone: () => void; onLeave: () => void }) {
  return (
    <TypedRound
      title="Fu"
      deal={dealFuHands}
      digits={3}
      answersTo={(hand) => [{ label: 'Total fu', value: countFuHand(hand)!.total }]}
      show={(hand, missed) => (
        <div
          className="fu-hand"
          key={[...hand.concealed, hand.winning].map(({ kind }) => kind).join()}
          data-kans={hand.kans.length || undefined}
        >
          <div className="fu-hand__place">
            {missed ? <GroupedHand win={countFuHand(hand)!} label="Winning hand" /> : <OpenHand hand={hand} />}
          </div>
          <p>
            {hand.won === 'ron' ? 'Ron' : 'Self-draw'}
            <span className="fu-hand__winds">
              {' '}
              Seat {windName(hand.seat)}, round {windName(ROUND_WIND)}
            </span>
          </p>
        </div>
      )}
      correct={(hand, [wrong]) => `${countFuHand(hand)!.total} fu, not ${wrong}`}
      explain={(hand) => <Working hand={hand} />}
      onDone={onDone}
      onLeave={onLeave}
    />
  );
}
