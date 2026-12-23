import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { tileName, type TileKind } from '../rules';
import { tileArt } from './art';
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
  /** Keeps the name written under the tile ("Show all names"). */
  showName?: boolean;
  /** Makes the tile a button. A long press shows the name and does not call this. */
  onPress?: () => void;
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
  showName = false,
  onPress,
  tabIndex = 0,
}: TileProps) {
  const face = faceDown ? undefined : kind;
  const name = face ? tileName(face) : undefined;
  const label = [name ?? 'face-down tile', drawn && 'just drawn', sideways && 'sideways']
    .filter(Boolean)
    .join(', ');

  const [peek, setPeek] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const lingerTimer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  const clearTimers = () => {
    window.clearTimeout(holdTimer.current);
    window.clearTimeout(lingerTimer.current);
  };
  useEffect(() => clearTimers, []);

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
    onPress && 'tile--button',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="tile__box">
        <span className="tile__body">
          {face && <img className="tile__art" src={tileArt(face)} alt="" draggable={false} />}
        </span>
      </span>
      {name && (showName || peek) && (
        // The label already carries the name, so this is for eyes only.
        <span className={showName ? 'tile__name' : 'tile__name tile__name--peek'} aria-hidden="true">
          {name}
        </span>
      )}
      {!name && showName && (
        // Keeps a face-down tile level with named neighbours, as in a closed Kan.
        <span className="tile__name" aria-hidden="true" />
      )}
      {name && !showName && !peek && (
        <span className="tile__name tile__name--focus" aria-hidden="true">
          {name}
        </span>
      )}
    </>
  );

  if (onPress) {
    return (
      <button
        type="button"
        className={className}
        aria-label={label}
        aria-pressed={selected || undefined}
        tabIndex={tabIndex}
        {...pointerHandlers}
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
      onContextMenu={(event) => event.preventDefault()}
    >
      {content}
    </span>
  );
}
