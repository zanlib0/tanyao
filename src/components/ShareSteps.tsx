import type { MethodStep } from '../rules';

/** The steps from fu to points, one below the other. */
export function ShareSteps({
  steps,
  label,
}: {
  steps: readonly MethodStep[];
  label: string;
}) {
  return (
    <ol className="share-steps" aria-label={label}>
      {steps.map(({ name, lines }) => (
        <li key={name}>
          {lines.length === 1 && !lines[0]!.includes(':') ? (
            `${name}: ${lines[0]}`
          ) : (
            <>
              {name}:
              {lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
