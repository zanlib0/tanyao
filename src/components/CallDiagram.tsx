import { useState } from 'react';
import { afterCall, CALL_STEPS, callSources, callTable, type CallKind, type Opponent } from '../rules';
import { CallTable } from './CallTable';
import { Choice, StepDiagram } from './StepDiagram';

const CALLS: Readonly<Record<CallKind, string>> = { pon: 'Pon', chii: 'Chii' };
export const SOURCES: Readonly<Record<Opponent, string>> = { left: 'Left', across: 'Across', right: 'Right' };

function missed(from: Opponent): string {
  const names = afterCall(from).misses.map((place) => SOURCES[place as Opponent]);
  if (names.length === 0) return 'Nobody misses a turn.';
  return `${names.join(' and ')} ${names.length === 1 ? 'misses' : 'miss'} a turn.`;
}

/** A Pon or a Chii made one step at a time. It opens on a finished one. */
export function CallDiagram() {
  const [call, setCall] = useState<CallKind>('pon');
  const [chosen, setChosen] = useState<Opponent>('across');
  const [step, setStep] = useState(CALL_STEPS.length - 1);

  const sources = callSources(call);
  const from = sources.includes(chosen) ? chosen : sources[0]!;

  return (
    <StepDiagram
      step={step}
      onStep={setStep}
      steps={[
        `${SOURCES[from]} discards.`,
        `Say “${CALLS[call]}” and take it.`,
        'Discard without drawing.',
        `Play goes on from your right. ${missed(from)}`,
      ]}
      choices={
        <>
          <Choice
            label="Call"
            names={CALLS}
            options={Object.keys(CALLS) as CallKind[]}
            chosen={call}
            onChoose={(other) => {
              setCall(other);
              setStep(0);
            }}
          />
          <Choice
            label="From"
            names={SOURCES}
            options={sources}
            chosen={from}
            onChoose={(other) => {
              setChosen(other);
              setStep(0);
            }}
          />
        </>
      }
    >
      {(next) => <CallTable table={callTable(call, from, CALL_STEPS[step]!)} corner={next} />}
    </StepDiagram>
  );
}
