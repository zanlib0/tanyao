import { useRef, useState } from 'react';
import { useTravel } from '../motion/travel';
import { afterCall, CALL_STEPS, callSources, callTable, type CallKind, type Opponent } from '../rules';
import { CallTable } from './CallTable';

const CALLS: Readonly<Record<CallKind, string>> = { pon: 'Pon', chii: 'Chii' };
const SOURCES: Readonly<Record<Opponent, string>> = { left: 'Left', across: 'Across', right: 'Right' };
const LAST = CALL_STEPS.length - 1;

function missed(from: Opponent): string {
  const names = afterCall(from).misses.map((place) => SOURCES[place as Opponent]);
  if (names.length === 0) return 'Nobody misses a turn.';
  return `${names.join(' and ')} ${names.length === 1 ? 'misses' : 'miss'} a turn.`;
}

/** A Pon or a Chii made one step at a time. It opens on a finished one. */
export function CallDiagram() {
  const [call, setCall] = useState<CallKind>('pon');
  const [chosen, setChosen] = useState<Opponent>('across');
  const [step, setStep] = useState(LAST);
  const root = useRef<HTMLDivElement>(null);
  const note = useTravel(root, { deal: false });

  const sources = callSources(call);
  const from = sources.includes(chosen) ? chosen : sources[0]!;

  return (
    <div className="call-diagram" ref={root}>
      <div className="call-diagram__choices">
        <span role="group" aria-label="Call">
          {(Object.keys(CALLS) as CallKind[]).map((other) => (
            <button
              key={other}
              type="button"
              className="button"
              aria-pressed={other === call}
              onClick={() => {
                setCall(other);
                setStep(0);
              }}
            >
              {CALLS[other]}
            </button>
          ))}
        </span>
        <span role="group" aria-label="From">
          {sources.map((other) => (
            <button
              key={other}
              type="button"
              className="button"
              aria-pressed={other === from}
              onClick={() => {
                setChosen(other);
                setStep(0);
              }}
            >
              {SOURCES[other]}
            </button>
          ))}
        </span>
      </div>
      <CallTable
        table={callTable(call, from, CALL_STEPS[step]!)}
        corner={
          <button
            type="button"
            className="button"
            onClick={() => {
              // Going on, the tiles travel; starting over, they are simply back.
              if (step < LAST) note();
              setStep(step < LAST ? step + 1 : 0);
            }}
          >
            {step < LAST ? 'Next' : 'Replay'}
          </button>
        }
      />
      <ol className="basics__steps call-diagram__steps">
        {[
          `${SOURCES[from]} discards.`,
          `Say “${CALLS[call]}” and take it.`,
          'Discard without drawing.',
          `Play goes on from your right. ${missed(from)}`,
        ].map((text, at) => (
          <li key={at} data-ahead={at > step || undefined}>
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}
