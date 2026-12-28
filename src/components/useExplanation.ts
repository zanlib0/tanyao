import { useCallback, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';

/** Between an explanation and its step, and the edge of the screen. */
const GAP = 8;
/** An explanation narrower than this is too hard to read beside its step. */
const NARROWEST = 224;
const WIDEST_BESIDE = 320;
const WIDEST = 448;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** The part of the screen below the pinned bar. */
function visible() {
  const root = document.documentElement;
  return {
    top: parseFloat(getComputedStyle(root).scrollPaddingTop) || GAP,
    bottom: root.clientHeight - GAP,
    right: root.clientWidth - GAP,
  };
}

/**
 * Puts an explanation where it covers neither its step nor the edge of the screen:
 * past the chart, else beside the step, else below or above it. It is laid over the
 * chart, so nothing else moves.
 */
function place(chart: HTMLElement, step: HTMLElement, box: HTMLElement) {
  const view = visible();
  const of = step.getBoundingClientRect();
  const all = chart.getBoundingClientRect();
  const set = (left: number, top: number, room: number) => {
    box.style.left = `${left - all.left}px`;
    box.style.top = `${top - all.top}px`;
    box.style.maxHeight = `${room}px`;
  };
  const heightAt = (width: number) => {
    box.style.width = `${width}px`;
    box.style.maxHeight = '';
    return box.offsetHeight;
  };

  const height = view.bottom - view.top;
  const beside = [
    { from: all.right + GAP, room: view.right - all.right - GAP },
    { from: of.right + GAP, room: view.right - of.right - GAP },
    { to: of.left - GAP, room: of.left - 2 * GAP },
  ].filter(({ room }) => room >= NARROWEST);
  for (const { from, to, room } of beside) {
    const width = Math.min(room, WIDEST_BESIDE);
    const tall = heightAt(width);
    // The last resort is to scroll inside it, where the whole height is free.
    if (tall > height && from !== beside.at(-1)!.from) continue;
    set(from ?? to! - width, clamp(of.top, view.top, Math.max(view.top, view.bottom - tall)), height);
    return;
  }

  const width = Math.min(view.right - GAP, WIDEST);
  const tall = heightAt(width);
  const left = clamp((of.left + of.right - width) / 2, GAP, view.right - width);
  const below = view.bottom - of.bottom - GAP;
  const above = of.top - GAP - view.top;
  if (tall <= below || below >= above) set(left, Math.max(of.bottom + GAP, view.top), below);
  else set(left, of.top - GAP - Math.min(tall, above), above);
}

interface Open<Id> {
  readonly id: Id;
  /** Pointing at a step shows its explanation only while the mouse is there. */
  readonly by: 'mouse' | 'focus' | 'press';
}

/**
 * The explanations of a chart's steps, one open at a time: on hover, on keyboard focus
 * and on a press. Escape or a press elsewhere closes it.
 */
export function useExplanation<Id extends string>() {
  const [open, setOpen] = useState<Open<Id> | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const steps = useRef(new Map<Id, HTMLElement>());
  /** Closed while the mouse is on it, so it stays closed until the mouse comes back. */
  const dismissed = useRef<Id | null>(null);
  const id = open?.id;

  useLayoutEffect(() => {
    if (id) place(chart.current!, steps.current.get(id)!, box.current!);
  }, [id]);

  // As the explanation goes, so do its listeners: after an ordinary effect they would outlast it for a moment.
  useLayoutEffect(() => {
    if (!id) return;
    const step = steps.current.get(id)!;
    const close = () => {
      dismissed.current = id;
      setOpen(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    // Not on the way down: a finger put down to scroll is not a tap.
    const onPointerUp = ({ target }: globalThis.PointerEvent) => {
      if (!step.contains(target as Node) && !box.current!.contains(target as Node)) setOpen(null);
    };
    const onMove = () => {
      const view = visible();
      const of = step.getBoundingClientRect();
      if (of.bottom <= view.top || of.top >= view.bottom) setOpen(null);
      else place(chart.current!, step, box.current!);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerup', onPointerUp);
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onMove);
      window.removeEventListener('resize', onMove);
    };
  }, [id]);

  const stepProps = useCallback(
    (step: Id) => ({
      ref: (element: HTMLElement | null) => {
        if (element) steps.current.set(step, element);
        else steps.current.delete(step);
      },
      onPointerEnter: () => {
        dismissed.current = null;
      },
      // Not on entering, which also happens when the page scrolls under a mouse at rest.
      onPointerMove: ({ pointerType }: PointerEvent) => {
        if (pointerType !== 'mouse' || dismissed.current === step) return;
        setOpen((now) => (now?.id === step ? now : { id: step, by: 'mouse' }));
      },
      onPointerLeave: ({ pointerType }: PointerEvent) => {
        if (pointerType !== 'mouse') return;
        setOpen((now) => (now?.id === step && now.by === 'mouse' ? null : now));
      },
    }),
    [],
  );

  const buttonProps = useCallback(
    (step: Id) => ({
      onFocus: ({ currentTarget }: FocusEvent) => {
        if (!currentTarget.matches(':focus-visible')) return;
        // The browser brings only the button into view.
        steps.current.get(step)!.scrollIntoView({ block: 'nearest' });
        setOpen({ id: step, by: 'focus' });
      },
      onBlur: () => setOpen((now) => (now?.id === step && now.by !== 'mouse' ? null : now)),
      onClick: () => {
        const closes = open?.id === step && open.by !== 'mouse';
        dismissed.current = closes ? step : null;
        setOpen(closes ? null : { id: step, by: 'press' });
      },
    }),
    [open],
  );

  return { open, chart, box, stepProps, buttonProps };
}
