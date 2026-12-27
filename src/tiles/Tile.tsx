import { useContext, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';
import { tileName, type TileKind } from '../rules';
import { tileArt } from './art';
import { NamesOnHover } from './names';
import { Tracing } from './Tracing';
import './tile.css';

/** How long a touch must be held to ask for the name instead of pressing. */
const LONG_PRESS_MS = 450;
/** How long the name stays after a long press is let go. */
const NAME_LINGER_MS = 1200;

export interface TileProps {
  /** Which face to show. Leave out only for a face-down tile. */
  kind?: TileKind;
  faceDown?: boolean;
  /** Turned a quarter, as the Riichi discard is. */
  sideways?: boolean;
  selected?: boolean;
  /** The tile just drawn. The caller also keeps it apart from the hand. */
  drawn?: boolean;
  /** The tile that completed a won hand, drawn or claimed. */
  winning?: boolean;
  /** Among the opponents' newest discards. */
  newest?: boolean;
  /** Marked as the discard that would have been best, or losing that mark. */
  mark?: 'best' | 'leaving';
  /** The shape its mnemonic describes is drawn over the art, if it describes one. */
  traced?: boolean;
  /** No name floats or opens, as while a tile is being dragged. */
  hushed?: boolean;
  /** Makes the tile a button. A long press shows the name and does not call this. */
  onPress?: () => void;
  /** Only a picture, as inside a button: no name, no focus, nothing read out. */
  picture?: boolean;
  /** Keys the tile's surroundings answer to, for `aria-keyshortcuts`. */
  shortcuts?: string;
  /** What a button tile does, read out in place of the tile's name. */
  label?: string;
  /** Face-up tiles are focusable so the name can be read; override for roving focus. */
  tabIndex?: number;
}

/** One tile. Its width is the CSS variable `--tile-width`. */
export function Tile({
  kind,
  faceDown = false,
  sideways = false,
  selected = false,
  drawn = false,
  winning = false,
  newest = false,
  mark,
  traced = false,
  hushed = false,
  picture = false,
  onPress,
  label: action,
  shortcuts,
  tabIndex = 0,
}: TileProps) {
  const face = faceDown ? undefined : kind;
  const name = face ? tileName(face) : undefined;
  const label = action ?? [name ?? 'face-down tile', drawn && 'just drawn', winning && 'winning tile', sideways && 'sideways', newest && 'newest']
    .filter(Boolean)
    .join(', ');

  const [peek, setPeek] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const lingerTimer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  const [focused, setFocused] = useState(false);
  const floating = useRef<HTMLSpanElement>(null);
  const named = useContext(NamesOnHover);
  const floats = Boolean(name) && named && !hushed && (peek || focused);
  // A name opened by a long press closes when a drag begins, and stays closed.
  if (hushed && peek) setPeek(false);
  // Keep the floating name on screen: slide it in from a side, or drop it below the tile.
  useLayoutEffect(() => {
    const element = floating.current;
    if (!element) return;
    element.style.removeProperty('--nudge');
    element.classList.remove('tile__name--below');
    const box = element.getBoundingClientRect();
    const margin = 4;
    const right = document.documentElement.clientWidth - margin;
    const nudge = box.left < margin ? margin - box.left : box.right > right ? right - box.right : 0;
    if (nudge) element.style.setProperty('--nudge', `${nudge}px`);
    if (box.top < margin) element.classList.add('tile__name--below');
  }, [floats]);

  const focusHandlers = {
    onFocus: (event: FocusEvent) => setFocused(event.currentTarget.matches(':focus-visible')),
    onBlur: () => setFocused(false),
  };

  const clearTimers = () => {
    window.clearTimeout(holdTimer.current);
    window.clearTimeout(lingerTimer.current);
  };
  useEffect(() => clearTimers, []);
  useEffect(() => {
    if (hushed) clearTimers();
  }, [hushed]);

  const pointerHandlers = {
    onPointerEnter: (event: PointerEvent) => {
      // Touch has no hover; it uses the long press below.
      if (event.pointerType === 'mouse') setPeek(true);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setPeek(false);
    },
    onPointerDown: (event: PointerEvent) => {
      longPressed.current = false;
      if (event.pointerType === 'mouse') return;
      clearTimers();
      setPeek(false);
      holdTimer.current = window.setTimeout(() => {
        longPressed.current = true;
        setPeek(true);
      }, LONG_PRESS_MS);
    },
    onPointerUp: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      window.clearTimeout(holdTimer.current);
      lingerTimer.current = window.setTimeout(() => setPeek(false), NAME_LINGER_MS);
    },
    onPointerCancel: () => {
      clearTimers();
      setPeek(false);
    },
  };

  const className = [
    'tile',
    face ? 'tile--face' : 'tile--back',
    sideways && 'tile--sideways',
    selected && 'tile--selected',
    drawn && 'tile--drawn',
    winning && 'tile--winning',
    newest && 'tile--newest',
    onPress && 'tile--button',
    mark && 'tile--best',
    mark === 'leaving' && 'tile--best-leaving',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="tile__box">
        <span className="tile__body">
          {face && <img className="tile__art" src={tileArt(face)} alt="" draggable={false} />}
          {face && traced && <Tracing kind={face} />}
          {mark && (
            <span className="tile__mark" aria-hidden="true">
              Best
            </span>
          )}
        </span>
      </span>
      {floats && (
        <span ref={floating} className="tile__name" aria-hidden="true">
          {name}
        </span>
      )}
    </>
  );

  if (picture) {
    return (
      <span className={className} aria-hidden="true">
        {content}
      </span>
    );
  }

  if (onPress) {
    return (
      <button
        type="button"
        className={className}
        aria-label={label}
        aria-pressed={selected || undefined}
        aria-keyshortcuts={shortcuts}
        tabIndex={tabIndex}
        {...pointerHandlers}
        {...focusHandlers}
        onKeyDown={() => {
          longPressed.current = false;
        }}
        onClick={() => {
          if (longPressed.current) longPressed.current = false;
          else onPress();
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      className={className}
      role="img"
      aria-label={label}
      tabIndex={face ? tabIndex : undefined}
      {...pointerHandlers}
      {...focusHandlers}
      onContextMenu={(event) => event.preventDefault()}
    >
      {content}
    </span>
  );
}
