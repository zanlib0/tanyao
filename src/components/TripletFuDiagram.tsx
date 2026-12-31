import { useState } from 'react';
import { DEFAULT_TRIPLET_BUILDER, tripletFuBuilder, type TripletBuilderState } from '../rules';
import { FuPieceTiles } from './FuPieceTiles';
import { Choice } from './StepDiagram';

const STATE_NAMES = { open: 'Open', closed: 'Closed' } as const;
const TILE_NAMES = { simple: '2-8', outside: '1, 9 or honour' } as const;
const SHAPE_NAMES = { triplet: 'Triplet', kan: 'Kan' } as const;

/**
 * Interactive triplet/Kan fu builder: toggle open/closed, simple/terminal-or-honour,
 * and triplet/Kan to see the tiles and the `2 -> ×2 -> ×2 -> ×4` calculation update live.
 */
export function TripletFuDiagram() {
  const [state, setState] = useState<TripletBuilderState>(DEFAULT_TRIPLET_BUILDER);
  const { piece, reason, steps, equation } = tripletFuBuilder(state);

  const note = !state.closed
    ? state.kan
      ? 'Open and added kans count the same.'
      : 'A triplet completed by ron counts as open too, even in a closed hand.'
    : state.kan
      ? 'A closed kan lies with its middle tiles face down.'
      : 'Closed means neither called nor completed by ron.';

  return (
    <div className="triplet-builder">
      <div className="triplet-builder__choices">
        <Choice
          label="Open or closed"
          names={STATE_NAMES}
          options={['open', 'closed']}
          chosen={state.closed ? 'closed' : 'open'}
          onChoose={(next) => setState((prev) => ({ ...prev, closed: next === 'closed' }))}
        />
        <Choice
          label="Shape"
          names={SHAPE_NAMES}
          options={['triplet', 'kan']}
          chosen={state.kan ? 'kan' : 'triplet'}
          onChoose={(next) => setState((prev) => ({ ...prev, kan: next === 'kan' }))}
        />
        <Choice
          label="Tile kind"
          names={TILE_NAMES}
          options={['simple', 'outside']}
          chosen={state.outside ? 'outside' : 'simple'}
          onChoose={(next) => setState((prev) => ({ ...prev, outside: next === 'outside' }))}
        />
      </div>

      <div className="triplet-builder__stage">
        <div className="triplet-builder__tiles">
          <FuPieceTiles piece={piece} />
        </div>
        <ol className="triplet-builder__steps" aria-label="Triplet fu calculation">
          {steps.map(({ id, label, factor, active, value }) => (
            <li key={id} data-active={active || undefined}>
              <span className="triplet-builder__step-label">{label}</span>
              <span className="triplet-builder__step-factor">
                {id === 'start' ? String(factor) : active ? `×${factor}` : 'no'}
              </span>
              <span className="triplet-builder__step-value">{active ? `= ${value}` : String(value)}</span>
            </li>
          ))}
        </ol>
        <p className="triplet-builder__total" aria-live="polite">
          <span>{reason}:</span> <b>{equation}</b>
        </p>
        <p className="triplet-builder__note">{note}</p>
      </div>
    </div>
  );
}
