import { newestOpponentDiscards, opponentSeats, windName, type RoundState } from '../rules';
import { River } from './River';

/** What each opponent has discarded, in turn order from the player's seat. */
export function Opponents({ state }: { state: RoundState }) {
  const newest = newestOpponentDiscards(state)[0]?.turn;
  return (
    <div className="opponents">
      {opponentSeats(state.deal.seat).map((seat) => (
        <div className="opponent" key={seat}>
          {/* The group's own name says it to a screen reader. */}
          <span className="rivers__name" aria-hidden="true">
            {windName(seat)}
          </span>
          <River
            className="river river--opponent"
            label={`${windName(seat)}’s discards`}
            discards={state.opponentDiscards.filter((discard) => discard.seat === seat)}
            newest={newest}
          />
        </div>
      ))}
    </div>
  );
}
