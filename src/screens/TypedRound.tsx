import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTravel } from '../motion/travel';
import type { Random } from '../rules';
import { RoundHead, useQuestions } from './DrillParts';

/** In rows of four. */
const KEYS = ['1', '2', '3', 'Delete', '4', '5', '6', '0', '7', '8', '9', 'OK'];

/**
 * One question at a time, answered with a number: typed, or pressed on keys of
 * its own, as a phone's keyboard would cover the question. Nothing here tells
 * the answer before it is given, and `show` must not either.
 */
export function TypedRound<T>({
  title,
  prompt,
  deal,
  digits,
  answerTo,
  show,
  correct,
  explain,
  onDone,
  onLeave,
}: {
  title: string;
  /** Names what to type. */
  prompt: string;
  deal: (random: Random) => readonly T[];
  /** The most an answer can have. */
  digits: number;
  answerTo: (question: T) => number;
  show: (question: T, missed: boolean) => ReactNode;
  /** What is said after a wrong answer, beside the way on. */
  correct: (question: T, wrong: string) => ReactNode;
  /** How the right answer is worked out. */
  explain: (question: T) => ReactNode;
  onDone: () => void;
  onLeave: () => void;
}) {
  const { asked, count, wrong, answer, goOn } = useQuestions(deal, onDone);
  const [entry, setEntry] = useState('');
  /** What the keys on the screen have entered, read out as it changes. */
  const [pressed, setPressed] = useState('');
  const missed = wrong !== null;

  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    (missed ? next : input).current!.focus({ preventScroll: true });
  }, [missed]);

  // Typing goes to the answer, wherever the focus is.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      const loose = event.key === 'Enter' && event.target === document.body;
      if (loose || /^(\d|Backspace)$/.test(event.key)) input.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // The second half of a double press on OK does not take the focus from Continue.
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (next.current && event.detail > 1) event.preventDefault();
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, []);

  const noteTravel = useTravel(root);
  const enter = () => {
    if (entry === '') return;
    window.scrollTo(0, 0);
    noteTravel();
    answer(String(Number(entry)), String(answerTo(asked)));
    setEntry('');
    setPressed('');
  };
  const press = (key: string) => {
    if (key === 'OK') return enter();
    const changed = key === 'Delete' ? entry.slice(0, -1) : (entry + key).slice(0, digits);
    setEntry(changed);
    setPressed(changed);
  };

  return (
    <main className="drill typed" ref={root}>
      <RoundHead title={title} count={count} onLeave={onLeave} />
      <div className="typed__question">
        <div className="typed__asked">{show(asked, missed)}</div>
        {missed ? (
          <div className="typed__say">
            <p id="typed-answer">{correct(asked, wrong)}</p>
            <button
              ref={next}
              type="button"
              className="button button--primary"
              aria-describedby="typed-answer"
              onClick={(event) => {
                // The second half of a double press on OK does not skip the correction.
                if (event.detail > 1) return;
                window.scrollTo(0, 0);
                goOn();
              }}
            >
              Continue
            </button>
          </div>
        ) : (
          <form
            className="typed__say"
            onSubmit={(event) => {
              event.preventDefault();
              enter();
            }}
          >
            <label htmlFor="typed-entry">{prompt}</label>
            <input
              ref={input}
              id="typed-entry"
              className="typed__entry"
              // No keyboard opens on a phone: the keys below are there for it.
              inputMode="none"
              autoComplete="off"
              value={entry}
              onChange={(event) => setEntry(event.target.value.replace(/\D/g, '').slice(0, digits))}
            />
            <span className="visually-hidden" aria-live="polite">
              {pressed}
            </span>
          </form>
        )}
      </div>
      {missed ? (
        <div className="typed__why">{explain(asked)}</div>
      ) : (
        <div className="typed__keys" role="group" aria-label="Number keys">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={key === 'OK' ? 'button button--primary' : 'button'}
              aria-label={key}
              // The focus stays in the answer, so that Enter still gives it.
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                // Nor is the second half of a double press an answer to the next question.
                if (key !== 'OK' || event.detail < 2) press(key);
              }}
            >
              {key === 'Delete' ? '⌫' : key}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
