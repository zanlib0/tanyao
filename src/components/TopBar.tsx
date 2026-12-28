import type { ReactNode, Ref } from 'react';

/**
 * The one bar at the top of every screen but the level picker: the way back and the
 * title on the left, status in the middle, actions on the right.
 */
export function TopBar({
  back = 'Levels',
  onBack,
  title,
  level: Heading = 'h1',
  titleRef,
  titleId,
  status,
  pinned = false,
  children,
}: {
  /** The name of the arrow, which has no visible word. */
  back?: string;
  onBack: () => void;
  title: string;
  level?: 'h1' | 'h2';
  /** Given where the title takes the focus as the screen opens. */
  titleRef?: Ref<HTMLHeadingElement>;
  titleId?: string;
  status?: ReactNode;
  /** Stays in view while the page scrolls. The table does not scroll, and places its own. */
  pinned?: boolean;
  /** The actions. */
  children?: ReactNode;
}) {
  const bar = (
    <header className="bar">
      <div className="bar__start">
        <button type="button" className="button button--quiet bar__back" aria-label={back} onClick={onBack}>
          <svg className="bar__arrow" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M17 10H4M9.5 4 3.5 10l6 6" />
          </svg>
        </button>
        <Heading ref={titleRef} id={titleId} className="bar__name" tabIndex={titleRef ? -1 : undefined}>
          <span>{title}</span>
        </Heading>
      </div>
      {status}
      <div className="bar__end">{children}</div>
    </header>
  );
  if (!pinned) return bar;
  // As wide as the table, whatever the width of the page below, so nothing in it moves.
  return (
    <div className="topbar">
      <div className="topbar__inner">{bar}</div>
    </div>
  );
}
