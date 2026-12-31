import { useState } from 'react';
import {
  DEALER_EXAMPLE,
  fuChoices,
  hanChoices,
  possibleHand,
  shareMethod,
  type FuPoints,
} from '../rules';
import { hanName, NumberPick } from './FuPaymentDiagram';
import { Choice } from './StepDiagram';
import { SEAT_NAMES } from './Wall';

const EXAMPLE: FuPoints = { ...DEALER_EXAMPLE, seat: 'south', won: 'self-draw' };
const WON = { 'self-draw': 'Tsumo', ron: 'Ron' } as const;

/**
 * Doubling fu and han into a share, then collecting and rounding the payouts,
 * one step at a time. Opens on step 1 with nothing worked out yet.
 */
export function DoublingDiagram() {
  const [hand, setHand] = useState<FuPoints>(EXAMPLE);
  const [step, setStep] = useState(0);
  const steps = shareMethod(hand);
  const last = steps.length - 1;

  const change = (part: Partial<FuPoints>) => {
    setHand(possibleHand({ ...hand, ...part }));
    setStep(0);
  };

  return (
    <div className="doubling">
      <div className="doubling__numbers">
        <NumberPick label="Fu" options={fuChoices(hand)} chosen={hand.fu} onPick={(fu) => change({ fu })} />
        <NumberPick
          label="Han"
          options={hanChoices(hand)}
          chosen={hand.han}
          onPick={(han) => change({ han })}
          name={hanName}
        />
      </div>
      <div className="doubling__choices">
        <Choice
          label="Won by"
          names={WON}
          options={['self-draw', 'ron']}
          chosen={hand.won}
          onChoose={(won) => change({ won })}
        />
        <Choice
          label="Winner"
          names={SEAT_NAMES}
          options={['south', 'east']}
          chosen={hand.seat}
          onChoose={(seat) => change({ seat })}
        />
      </div>
      <div className="doubling__controls">
        {/* Stays in place at step 1, so keyboard focus is never dropped. */}
        <button
          type="button"
          className="button"
          aria-disabled={step === 0}
          onClick={() => setStep((at) => Math.max(at - 1, 0))}
        >
          Back
        </button>
        <button
          type="button"
          className="button"
          onClick={() => setStep((at) => (at < last ? at + 1 : 0))}
        >
          {step < last ? 'Next' : 'Replay'}
        </button>
        <span className="doubling__progress" aria-live="polite">
          Step {step + 1} of {steps.length}
        </span>
      </div>
      <ol className="doubling__steps" aria-label="Doubling steps">
        {steps.slice(0, step + 1).map(({ name, lines }, at) => (
          <li key={name} aria-current={at === step ? 'step' : undefined}>
            <span className="doubling__step-name">
              {at + 1}. {name}
            </span>
            {lines.map((line) => (
              <span key={line} className="doubling__step-line">
                {line}
              </span>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
