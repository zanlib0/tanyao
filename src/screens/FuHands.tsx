import { calledOrder, CallLayout } from '../components/CalledGroup';
import { GroupedHand } from '../components/GroupedHand';
import { Kans } from '../components/Kans';
import { Piece } from '../components/Piece';
import { Roving } from '../components/Roving';
import {
  countFuHand,
  dealFuHands,
  ROUND_WIND,
  windName,
  type FuCall,
  type FuHand,
  type Tile,
} from '../rules';
import { TypedRound } from './TypedRound';

const CALL_NAMES = { chii: 'Chii', pon: 'Pon', kan: 'Open Kan', 'added-kan': 'Added Kan' } as const;

const orderOf = ({ called, own, from, added }: FuCall) => calledOrder(called, own, from, added);

/** The hand as it was won: sorted and not split, with the winning tile and the groups apart. */
function Unsplit({ hand: { concealed, winning, kans, calls } }: { hand: FuHand }) {
  // Where each called tile comes among all the tiles, for the arrow keys.
  const called: readonly Tile[] = calls.flatMap(orderOf);
  const before = concealed.length + 1 + kans.length * 4;
  const closedKans = (tabIndex: (index: number) => number) => (
    <Kans kans={kans} tabIndex={(index) => tabIndex(concealed.length + 1 + index)} />
  );
  return (
    <Roving className="fu-hand__tiles" label="Winning hand" count={before + called.length}>
      {(tabIndex) => (
        <>
          {concealed.map((tile, index) => (
            <Piece key={tile.id} tile={tile} tabIndex={tabIndex(index)} />
          ))}
          <span className="fu-hand__winning">
            <Piece tile={winning} winning tabIndex={tabIndex(concealed.length)} />
          </span>
          {calls.length > 0 ? (
            // Open, the groups apart keep together.
            <div className="fu-hand__melds">
              {closedKans(tabIndex)}
              {calls.map((call) => (
                <div key={call.called.id} className="fu-hand__call" role="group" aria-label={CALL_NAMES[call.type]}>
                  <CallLayout
                    called={call.called}
                    own={call.own}
                    from={call.from}
                    added={call.added}
                    show={(tile, sideways) => (
                      <Piece tile={tile} sideways={sideways} tabIndex={tabIndex(before + called.indexOf(tile))} />
                    )}
                  />
                </div>
              ))}
            </div>
          ) : (
            closedKans(tabIndex)
          )}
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
export function FuHands({ title, onDone, onLeave }: { title: string; onDone: () => void; onLeave: () => void }) {
  return (
    <TypedRound
      title={title}
      deal={dealFuHands}
      digits={3}
      answersTo={(hand) => [{ label: 'Total fu', value: countFuHand(hand)!.total }]}
      show={(hand, missed) => (
        <div
          className="fu-hand"
          key={[...hand.concealed, hand.winning].map(({ kind }) => kind).join()}
          data-kans={hand.kans.length || undefined}
          data-called={hand.calls.length || undefined}
        >
          <div className="fu-hand__place">
            {missed ? (
              <GroupedHand win={{ ...countFuHand(hand)!, calls: hand.calls }} label="Winning hand" />
            ) : (
              <Unsplit hand={hand} />
            )}
          </div>
          <p>
            {hand.won === 'ron' ? 'Ron' : 'Self-draw'}
            <span className="fu-hand__winds">
              {' '}
              Seat {windName(hand.seat)}, prevalent {windName(ROUND_WIND)}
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
