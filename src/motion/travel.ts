/**
 * Moves tiles between their real places. Positions are noted just before the
 * screen changes; afterwards each tile starts from where it was and settles
 * where it now is (first, last, invert, play).
 *
 * Only the picture of a tile moves (`.tile__box`). The button around it is
 * already in its final place, so a press there works while the tile is still on
 * its way. Only transform and opacity are animated.
 */
import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

interface Place {
  readonly rect: DOMRect;
  readonly faceDown: boolean;
  readonly sideways: boolean;
  /** Set aside among the Kan replacement tiles. */
  readonly replacement: boolean;
  /** In the player's fingers. */
  readonly dragged?: boolean;
}

/** A duration token in milliseconds, whichever unit the stylesheet kept it in. */
function duration(styles: CSSStyleDeclaration, name: string): number {
  const value = styles.getPropertyValue(name).trim();
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000) || 0;
}

export function motionTokens() {
  const styles = getComputedStyle(document.documentElement);
  return {
    shift: duration(styles, '--motion-shift'),
    travel: duration(styles, '--motion-travel'),
    event: duration(styles, '--motion-event'),
    /** The wait that lets a discard be seen before the next draw leaves the wall. */
    beat: duration(styles, '--motion-beat'),
    stagger: duration(styles, '--motion-stagger'),
    settle: styles.getPropertyValue('--ease-settle').trim() || 'ease-out',
  };
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pieces = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-piece]')];

function placeOf(piece: HTMLElement): Place {
  const tile = piece.querySelector('.tile')!;
  return {
    rect: tile.querySelector('.tile__box')!.getBoundingClientRect(),
    faceDown: tile.classList.contains('tile--back'),
    sideways: tile.classList.contains('tile--sideways'),
    replacement: piece.closest('.wall__dead') !== null,
    dragged: piece.dataset.dragging !== undefined,
  };
}

/** Where the next tile leaves the wall. */
function wallPlace(root: HTMLElement): Place | null {
  const piece = root.querySelector<HTMLElement>('.wall__tiles [data-piece]');
  return piece && placeOf(piece);
}

/**
 * Turns a tile over half way along its path. Until then `::after` shows the side
 * it had: the back of a tile now face up, or the blank face of one now face down.
 */
function turnOver(piece: HTMLElement, timing: KeyframeAnimationOptions) {
  const body = piece.querySelector<HTMLElement>('.tile__body')!;
  body.animate(
    [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.06)' }, { transform: 'scaleX(1)' }],
    { ...timing, easing: 'ease-in-out' },
  );
  body.animate(
    [
      { opacity: 1 },
      { opacity: 1, offset: 0.5 },
      { opacity: 0, offset: 0.5 },
      { opacity: 0 },
    ],
    { ...timing, easing: 'linear', pseudoElement: '::after' },
  );
}

/** The flight each raised tile is on. */
const flights = new WeakMap<HTMLElement, Animation>();

/** Lays a tile back down among the others, unless `flight` is given and is no longer its own. */
function land(piece: HTMLElement, flight?: Animation) {
  if (flight && flights.get(piece) !== flight) return;
  flights.delete(piece);
  piece.style.removeProperty('z-index');
  piece.querySelector<HTMLElement>('.tile__box')!.style.removeProperty('pointer-events');
}

function move(
  piece: HTMLElement,
  from: Place,
  tokens: ReturnType<typeof motionTokens>,
  { deal, arranging = false }: { deal?: number; arranging?: boolean } = {},
) {
  const box = piece.querySelector<HTMLElement>('.tile__box')!;
  const to = placeOf(piece);
  const dx = from.rect.x + from.rect.width / 2 - (to.rect.x + to.rect.width / 2);
  const dy = from.rect.y + from.rect.height / 2 - (to.rect.y + to.rect.height / 2);
  // Compare short sides, which a quarter turn does not change.
  const scale =
    Math.min(from.rect.width, from.rect.height) / Math.min(to.rect.width, to.rect.height) || 1;
  const turned = Number(from.sideways) - Number(to.sideways);
  const turning = from.faceDown && !to.faceDown;
  const hiding = !from.faceDown && to.faceDown;
  const distance = Math.hypot(dx, dy);
  if (distance < 1 && Math.abs(scale - 1) < 0.02 && !turned && !turning && !hiding) return;

  const group = piece.closest<HTMLElement>('[data-group]');
  // Tiles the player moves slide along the hand, with no arc and no waiting.
  const far = !arranging && distance > to.rect.width * 2;
  let length = far ? tokens.travel : tokens.shift;
  let delay = 0;
  if (arranging) {
    length = tokens.shift;
  } else if (deal !== undefined) {
    length = tokens.travel;
    delay = deal * tokens.stagger;
  } else if (group) {
    // The winning hand comes apart group by group.
    length = tokens.event;
    delay = Number(group.dataset.group) * tokens.stagger * 3;
  } else if (turning) {
    length = tokens.travel;
    // A replacement tile waits for the Kan to be set down.
    delay = from.replacement ? tokens.travel : tokens.beat;
  } else if (hiding) {
    length = tokens.event;
  } else if (turned) {
    length = tokens.event;
  } else if (!piece.closest('.river')) {
    delay = tokens.beat / 3;
  }

  const start = `translate(${dx}px, ${dy}px) rotate(${turned * 90}deg) scale(${scale})`;
  const rest = 'translate(0, 0) rotate(0deg) scale(1)';
  // A long journey lifts off the table on the way.
  const lift = far
    ? [
        {
          transform: `translate(${dx * 0.4}px, ${dy * 0.4 - to.rect.height * 0.3}px) rotate(${turned * 45}deg) scale(${(1 + scale) / 2 + 0.08})`,
          offset: 0.55,
        },
      ]
    : [];
  const timing: KeyframeAnimationOptions = { duration: length, delay, fill: 'backwards' };

  piece.style.zIndex = far || from.dragged ? '8' : '6';
  box.style.pointerEvents = 'none';
  const animation = box.animate([{ transform: start }, ...lift, { transform: rest }], {
    ...timing,
    easing: tokens.settle,
  });
  flights.set(piece, animation);
  // Told a little late, when the tile may already be on its next flight.
  animation.addEventListener('finish', () => land(piece, animation));
  if (turning || hiding) turnOver(piece, timing);
  // The mark of a new tile appears once it has landed.
  if (turning && box.parentElement!.matches('.tile--drawn, .tile--winning, .tile--newest')) {
    box.animate([{ opacity: 0 }, { opacity: 0, offset: 0.85 }, { opacity: 1 }], {
      ...timing,
      pseudoElement: '::after',
    });
  }
}

/**
 * Call the returned function just before moving pieces under `rootRef` about: after
 * the next render they travel from where they were. On first showing, the pieces
 * in `.hand` are dealt out of the `.wall`, unless `deal` is off; later the opponents' new discards
 * come from there too.
 */
export function useTravel(
  rootRef: RefObject<HTMLElement | null>,
  { deal = true }: { deal?: boolean } = {},
) {
  const before = useRef<Map<string, Place> | null>(null);
  const wall = useRef<Place | null>(null);
  const dealt = useRef(!deal);
  const arranging = useRef(false);

  const note = useCallback((why?: 'arrange') => {
    const element = rootRef.current;
    if (!element) return;
    arranging.current = why === 'arrange';
    wall.current = wallPlace(element);
    before.current = new Map(pieces(element).map((p) => [p.dataset.piece!, placeOf(p)]));
  }, [rootRef]);

  useLayoutEffect(() => {
    const element = rootRef.current!;
    const from = before.current;
    before.current = null;
    const dealing = !dealt.current;
    dealt.current = true;
    if (reducedMotion() || (!from && !dealing)) return;

    const all = pieces(element);
    // Anything still moving jumps to its place before it is measured.
    for (const piece of all) {
      piece.querySelectorAll('.tile__box, .tile__body').forEach((part) => {
        part.getAnimations({ subtree: true }).forEach((animation) => {
          // The stylesheet's own animations, such as the uradora turning, are left to run.
          if (!(animation instanceof CSSAnimation)) animation.cancel();
        });
      });
      // A flight cut short never finishes.
      land(piece);
    }
    const tokens = motionTokens();

    if (from) {
      let landing = 0;
      for (const piece of all) {
        const place = from.get(piece.dataset.piece!);
        if (place) move(piece, place, tokens, { arranging: arranging.current });
        else if (wall.current && piece.closest('.river--opponent')) {
          move(piece, wall.current, tokens, { deal: landing++ });
        }
      }
      return;
    }
    const origin = wallPlace(element);
    if (!origin) return;
    element
      .querySelectorAll<HTMLElement>('.hand [data-piece]')
      .forEach((piece, index) => move(piece, origin, tokens, { deal: index }));
  });

  return note;
}
