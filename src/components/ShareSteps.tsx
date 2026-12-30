import type { MethodStep } from '../rules';

/** The steps from fu to points, one below the other. */
export function ShareSteps({
  steps,
  label,
  numbered = false,
}: {
  steps: readonly MethodStep[];
  label: string;
  numbered?: boolean;
}) {
  return (
    <ol className={numbered ? 'share-steps share-steps--numbered' : 'share-steps'} aria-label={label}>
      {steps.map(({ name, lines }) => (
        <li key={name}>
          {lines.length === 1 ? (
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
