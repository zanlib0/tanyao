import { useState, type KeyboardEvent, type ReactNode } from 'react';

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * A row of tiles that is a single tab stop: the arrow keys, Home and End move
 * within it. `children` is told which tab index each position gets.
 */
export function Roving({
  count,
  label,
  className,
  start = 0,
  children,
}: {
  count: number;
  label: string;
  className: string;
  /** The position Tab lands on before the arrows are used. */
  start?: number;
  children: (tabIndex: (index: number) => number) => ReactNode;
}) {
  const [chosen, setChosen] = useState<number | null>(null);
  const current = Math.min(chosen ?? start, count - 1);

  const items = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>('.tile[tabindex]'),
  ];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const all = items(event.currentTarget);
    const at = all.indexOf(event.target as HTMLElement);
    if (at < 0) return;
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = all.length - 1;
    else if (event.key in STEPS) next = (at + STEPS[event.key]! + all.length) % all.length;
    else return;
    event.preventDefault();
    all[next]!.focus();
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={className}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        const at = items(event.currentTarget).indexOf(event.target as HTMLElement);
        if (at >= 0) setChosen(at);
      }}
    >
      {children((index) => (index === current ? 0 : -1))}
    </div>
  );
}
