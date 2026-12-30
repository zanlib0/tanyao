import { useRef, type ReactNode } from 'react';
import { useTravel } from '../motion/travel';

/** A row of buttons, one of them pressed. */
export function Choice<T extends string>({
  label,
  names,
  options,
  chosen,
  onChoose,
}: {
  label: string;
  names: Readonly<Record<T, string>>;
  options: readonly T[];
  chosen: T;
  onChoose: (option: T) => void;
}) {
  return (
    <span role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="button"
          aria-pressed={option === chosen}
          onClick={() => onChoose(option)}
        >
          {names[option]}
        </button>
      ))}
    </span>
  );
}

/**
 * Something done one step at a time: what to show, a picture of it with its `Piece`s
 * travelling, and the steps in words. The picture is given the button that goes on, and
 * what to call before it moves pieces of its own.
 */
export function StepDiagram({
  choices,
  step,
  steps,
  onStep,
  children,
}: {
  choices?: ReactNode;
  step: number;
  steps: readonly string[];
  onStep: (step: number) => void;
  children: (next: ReactNode, note: () => void) => ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const note = useTravel(root, { deal: false });
  const more = step < steps.length - 1;

  return (
    <div className="call-diagram" ref={root}>
      {choices && <div className="call-diagram__choices">{choices}</div>}
      {children(
        <button
          type="button"
          className="button"
          onClick={() => {
            // Going on, the tiles travel; starting over, they are simply back.
            if (more) note();
            onStep(more ? step + 1 : 0);
          }}
        >
          {more ? 'Next' : 'Replay'}
        </button>,
        note,
      )}
      <ol className="basics__steps call-diagram__steps">
        {steps.map((text, at) => (
          <li key={at} data-ahead={at > step || undefined} aria-current={at === step ? 'step' : undefined}>
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}
