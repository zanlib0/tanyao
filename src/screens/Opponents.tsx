import { newestOpponentDiscards, opponentName, opponentSeats, type RoundState } from '../rules';
import { River } from './River';

/**
 * What each opponent has discarded: by seat in turn order, by position as they
 * sit, so that the one called right is on the right.
 */
export function Opponents({ state }: { state: RoundState }) {
  const newest = newestOpponentDiscards(state)[0]?.turn;
  const seats = opponentSeats(state.deal.seat);
  if (state.level.seats.length === 1) seats.reverse();
  return (
    <div className="opponents">
      {seats.map((seat) => {
        const { name, discards } = opponentName(state.level, state.deal.seat, seat);
        return (
          <div className="opponent" key={seat}>
            {/* The group's own name says it to a screen reader. */}
            <span className="rivers__name" aria-hidden="true">
              {name}
            </span>
            <River
              className="river river--opponent"
              label={discards}
              discards={state.opponentDiscards.filter((discard) => discard.seat === seat)}
              newest={newest}
            />
          </div>
        );
      })}
    </div>
  );
}
