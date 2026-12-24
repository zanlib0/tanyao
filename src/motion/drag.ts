/**
 * Rearranging the hand by dragging a tile, with mouse, pen or touch.
 *
 * A press becomes a drag once the pointer has moved a few pixels, and from then
 * on it can never discard. During the drag nothing is re-ordered: the held tile
 * follows the pointer and its neighbours part, by transforms alone. The new
 * order is applied on release, and `travel` settles everything from where it
 * was seen.
 */
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

/** How far a pointer may wander and still be a press. A finger is less steady. */
const SLOP = { mouse: 4, touch: 8 };

interface Point {
  x: number;
  y: number;
}

interface Handlers {
  onStart: () => void;
  /** Released, or given up. `to` is the new position in the hand, or null to stay. */
  onDrop: (id: number, to: number | null) => void;
}

const centre = (element: Element): Point => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2 + window.scrollX, y: box.y + box.height / 2 + window.scrollY };
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The click a browser sends after a drag must not discard. */
function swallowNextClick() {
  const swallow = (event: MouseEvent) => {
    // A click with no pointer behind it is not the drag's.
    if (event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const done = () => {
    window.removeEventListener('click', swallow, true);
    window.removeEventListener('pointerdown', done, true);
    window.removeEventListener('keydown', done, true);
  };
  window.addEventListener('click', swallow, true);
  window.addEventListener('pointerdown', done, true);
  window.addEventListener('keydown', done, true);
}

/** Everything about one drag that is fixed when it starts. */
function lift(root: HTMLElement, piece: HTMLElement, pointerType: string) {
  // Anything still on its way arrives, so that real places are measured.
  for (const part of root.querySelectorAll('.tile__box, .tile__body')) {
    for (const animation of part.getAnimations({ subtree: true })) {
      if (!(animation instanceof CSSAnimation)) animation.finish();
    }
  }
  const held = [...root.querySelectorAll<HTMLElement>('.hand__held > [data-piece]')];
  const own = held.indexOf(piece);
  const home = centre(piece);
  const width = piece.getBoundingClientRect().width;
  const height = piece.querySelector('.tile__box')!.getBoundingClientRect().height;
  const slots = held.map(centre);
  const drawnSlot = root.querySelector('.hand__drawn')!;

  // The places the hand can be let go over, with half a tile to spare.
  const areas = [...slots, home];
  const bounds = {
    left: Math.min(...areas.map((at) => at.x)) - width,
    right: Math.max(...areas.map((at) => at.x)) + width,
    top: Math.min(...areas.map((at) => at.y)) - height * 0.9,
    bottom: Math.max(...areas.map((at) => at.y)) + height * 0.9,
  };

  // The drawn tile makes the hand one longer: find where the last place will be.
  if (own < 0) {
    const last = slots.at(-1)!;
    const next = { x: last.x + width + 1, y: last.y };
    const edge = root.querySelector('.hand')!.getBoundingClientRect().right + window.scrollX;
    if (next.x + width / 2 > edge + 1) {
      const gap = parseFloat(getComputedStyle(drawnSlot.parentElement!).rowGap) || 0;
      next.x = slots[0]!.x;
      next.y += piece.getBoundingClientRect().height + gap;
    }
    slots.push(next);
  }

  /** Where the tile would go if let go now. */
  const target = (pointer: Point, carried: Point): number | null => {
    if (
      pointer.x < bounds.left ||
      pointer.x > bounds.right ||
      pointer.y < bounds.top ||
      pointer.y > bounds.bottom
    ) {
      return null;
    }
    let best = own < 0 ? null : own;
    let nearest = distance(carried, own < 0 ? home : slots[own]!);
    slots.forEach((slot, index) => {
      const away = distance(carried, slot);
      if (away < nearest) {
        nearest = away;
        best = index;
      }
    });
    return best;
  };

  /** The neighbours make room. */
  const part = (to: number | null) => {
    let at = 0;
    held.forEach((other, index) => {
      if (other === piece) return;
      const place = to === null ? index : at < to ? at : at + 1;
      at += 1;
      const dx = slots[place]!.x - slots[index]!.x;
      const dy = slots[place]!.y - slots[index]!.y;
      other.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : '';
    });
  };

  root.dataset.dragging = '';
  delete root.dataset.settling;
  piece.dataset.dragging = pointerType === 'mouse' ? 'mouse' : 'touch';
  document.body.classList.add('dragging');
  window.getSelection()?.removeAllRanges();

  return {
    home,
    /** How far above the pointer's grip the tile is seen, as the stylesheet lifts it. */
    raise: height * (pointerType === 'mouse' ? 0.12 : 0.5),
    target,
    part,
    putDown() {
      delete root.dataset.dragging;
      delete piece.dataset.dragging;
      document.body.classList.remove('dragging');
      for (const other of [...held, piece]) other.style.removeProperty('transform');
    },
  };
}

/** Holds off the hover lift under a resting mouse while the tile settles. */
function settle(root: HTMLElement) {
  root.dataset.settling = '';
  window.addEventListener('pointermove', () => delete root.dataset.settling, { once: true });
}

/** Follows one press until the pointer is let go. Returns a way to abandon it. */
function follow(
  root: HTMLElement,
  piece: HTMLElement,
  down: PointerEvent,
  handlers: RefObject<Handlers>,
  over: () => void,
): () => void {
  const slop = down.pointerType === 'mouse' ? SLOP.mouse : SLOP.touch;
  const start = { x: down.clientX, y: down.clientY };
  let pointer = start;
  /** Set while the tile is up. */
  let drag: ReturnType<typeof lift> | null = null;
  let to: number | null = null;
  /** A drag has happened, so the release must not press. */
  let dragged = false;
  const startScroll = { x: window.scrollX, y: window.scrollY };

  const update = () => {
    if (!drag) return;
    const dx = pointer.x - start.x + window.scrollX - startScroll.x;
    const dy = pointer.y - start.y + window.scrollY - startScroll.y;
    piece.style.transform = `translate(${dx}px, ${dy}px)`;
    const next = drag.target(
      { x: pointer.x + window.scrollX, y: pointer.y + window.scrollY },
      { x: drag.home.x + dx, y: drag.home.y + dy - drag.raise / 2 },
    );
    if (next !== to) {
      to = next;
      drag.part(to);
    }
  };
  const begin = () => {
    dragged = true;
    // Gone if the keyboard played a move while the pointer was held.
    if (!piece.isConnected) return;
    drag = lift(root, piece, down.pointerType);
    to = null;
    const at = [...root.querySelectorAll('.hand__held > [data-piece]')].indexOf(piece);
    if (at >= 0) to = at;
    handlers.current.onStart();
  };

  /** Puts the tile down, at `place`, or back where it was. */
  const release = (place: number | null) => {
    if (!drag) return;
    const lifted = drag;
    drag = null;
    // Positions are noted by `onDrop` while the tile is still where it is seen.
    handlers.current.onDrop(Number(piece.dataset.piece), place);
    lifted.putDown();
    settle(root);
  };

  const moved = (event: PointerEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (!dragged && distance(pointer, start) > slop) begin();
    update();
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    // The release happened somewhere the page was not told of.
    if (event.pointerType === 'mouse' && event.buttons === 0) stop();
    else moved(event);
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    moved(event);
    release(to);
    if (dragged) swallowNextClick();
    stop();
  };
  const onCancel = (event: PointerEvent) => {
    if (event.pointerId === down.pointerId) stop();
  };
  const onKey = (event: KeyboardEvent) => {
    if (!drag || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    // The pointer is still down, so this press is followed to its end.
    if (event.key === 'Escape') release(null);
  };
  /** Other presses do nothing while a tile is being dragged, or was just put back. */
  const ignore = (event: Event) => {
    if (!dragged || (event as PointerEvent).pointerId === down.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onMenu = (event: Event) => dragged && event.preventDefault();
  // The slots are no longer where they were measured. The press is still followed.
  const putBack = () => release(null);

  const listeners = [
    ['pointermove', onMove],
    ['pointerup', onUp],
    ['pointercancel', onCancel],
    ['keydown', onKey],
    ['click', ignore],
    ['pointerdown', ignore],
    ['contextmenu', onMenu],
    ['scroll', update],
    ['resize', putBack],
    ['blur', (event: Event) => event.target === window && putBack()],
  ] as [string, EventListener][];

  function stop() {
    release(null);
    for (const [type, listener] of listeners) window.removeEventListener(type, listener, true);
    over();
  }

  for (const [type, listener] of listeners) window.addEventListener(type, listener, true);
  return stop;
}

/** The returned handler goes on `onPointerDown` of an element around the hand. */
export function useDrag(rootRef: RefObject<HTMLElement | null>, handlers: Handlers) {
  const latest = useRef(handlers);
  const abandon = useRef<(() => void) | null>(null);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => () => abandon.current?.(), []);

  return (event: ReactPointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    const piece = (event.target as HTMLElement)
      .closest('button.tile')
      ?.closest<HTMLElement>('[data-piece]');
    if (!piece) return;
    // A release that never arrived must not leave two presses being followed.
    abandon.current?.();
    abandon.current = follow(rootRef.current!, piece, event.nativeEvent, latest, () => {
      abandon.current = null;
    });
  };
}
