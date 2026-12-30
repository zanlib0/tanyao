import { useState } from 'react';
import {
  KAN_STEPS,
  kanHand,
  kanSources,
  kanTable,
  type KanDeadWall,
  type KanKind,
  type KanStep,
  type Opponent,
  type Tile,
} from '../rules';
import { SOURCES } from './CallDiagram';
import { CallTable } from './CallTable';
import { Piece } from './Piece';
import { Choice, StepDiagram } from './StepDiagram';

const KANS: Readonly<Record<KanKind, string>> = { closed: 'Closed', open: 'Open', added: 'Added' };
const HAND = {
  'stays closed': 'Your hand stays closed.',
  opens: 'Your hand is now open.',
  'was open': 'Your hand was already open.',
} as const;

function words(kan: KanKind, from: Opponent, step: KanStep): string {
  switch (step) {
    case 'ready':
      return {
        closed: 'You have a triplet in your hand and draw the fourth tile.',
        open: `You have a triplet in your hand and ${SOURCES[from]} discards the fourth tile.`,
        added: `You have a pon from ${from === 'across' ? '' : 'the '}${from}, and draw the fourth.`,
      }[kan];
    case 'made': {
      const how = { closed: 'set down all four', open: 'take it', added: 'add it to the pon' }[kan];
      return `Say "kan" and ${how}. ${HAND[kanHand(kan)]}`;
    }
    case 'replacement':
      return 'Draw a replacement tile from the dead wall. The last tile of the wall is moved to the dead wall.';
    case 'discarded':
      return 'Discard another tile.';
    case 'indicator':
      return `Turn up a new dora indicator${kan === 'closed' ? ' before drawing' : ''}.`;
  }
}

/** The dead wall and the last stack beside it, both layers seen, the break at the left. */
function DeadWallLayers({ dead }: { dead: KanDeadWall }) {
  const show = (tile: Tile | undefined) =>
    tile ? (
      <Piece tile={tile} faceDown={!dead.indicators.includes(tile)} tabIndex={-1} />
    ) : (
      <span className="call-table__gap" />
    );
  return (
    <div className="dead-wall">
      <span className="dead-wall__ends" aria-hidden="true">
        <span>← break</span>
        <span>rest of the wall →</span>
      </span>
      <div className="dead-wall__row">
        <ol aria-label="Dead wall, from the break">
          {dead.stacks.map(({ top, under }, at) => (
            <li key={at}>
              {show(top)}
              {show(under)}
              <span aria-hidden="true">{at + 1}</span>
            </li>
          ))}
          {dead.joined && <li className="dead-wall__joined">{show(dead.joined)}</li>}
        </ol>
        <span className="dead-wall__last" role="group" aria-label="Last of the wall">
          {show(dead.rest.top)}
          {show(dead.rest.under)}
        </span>
      </div>
    </div>
  );
}

/** Each kind of Kan made one step at a time. It opens on a finished one. */
export function KanDiagram() {
  const [kan, setKan] = useState<KanKind>('open');
  const [from, setFrom] = useState<Opponent>('across');
  const [step, setStep] = useState(KAN_STEPS.open.length - 1);

  const steps = KAN_STEPS[kan];
  const sources = kanSources(kan);
  const { dead, ...table } = kanTable(kan, from, steps[step]!);

  return (
    <StepDiagram
      step={step}
      onStep={setStep}
      steps={steps.map((each) => words(kan, from, each))}
      choices={
        <span className="kan-choices">
          <Choice
            label="Kan"
            names={KANS}
            options={Object.keys(KANS) as KanKind[]}
            chosen={kan}
            onChoose={(other) => {
              setKan(other);
              setStep(0);
            }}
          />
          {sources.length > 0 && (
            <Choice
              label="From"
              names={SOURCES}
              options={sources}
              chosen={from}
              onChoose={(other) => {
                setFrom(other);
                setStep(0);
              }}
            />
          )}
        </span>
      }
    >
      {(next) => (
        <div className="kan-table">
          <DeadWallLayers dead={dead} />
          <CallTable table={table} corner={next} />
        </div>
      )}
    </StepDiagram>
  );
}
