/** What the drills share: the pages around a round, and the round itself. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TopBar } from '../components/TopBar';
import { newSeed } from '../game/session';
import { askAgain, createRandom, type Random } from '../rules';

/** Something to look over, before a round and again after one. */
export function DrillIntro({
  title,
  done,
  next,
  onStart,
  onLeave,
  children,
}: {
  title: string;
  /** A round has just been finished. */
  done: boolean;
  /** The way on: at the end, or first once a round is done. */
  next: ReactNode;
  onStart: () => void;
  onLeave: () => void;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <TopBar pinned title={title} titleRef={heading} onBack={onLeave}>
        <button type="button" className="button button--primary" onClick={onStart}>
          {done ? 'Again' : 'Start'}
        </button>
      </TopBar>
      <main className="drill drill--intro">
        {done && next}
        {children}
        {!done && next}
      </main>
    </>
  );
}

/**
 * A drill with a stop of its own: a round at once, and a short screen once it is over.
 * Neither adds to the browser's history, so Back leaves the drill.
 */
export function DrillPage({
  title,
  outcome,
  next,
  onLeave,
  round,
}: {
  title: string;
  /** What is said once a round is over. */
  outcome: string;
  /** The way on. */
  next: ReactNode;
  onLeave: () => void;
  round: (onDone: () => void) => ReactNode;
}) {
  const [done, setDone] = useState(false);
  if (!done) return round(() => setDone(true));
  return <DrillDone title={title} outcome={outcome} next={next} onAgain={() => setDone(false)} onLeave={onLeave} />;
}

function DrillDone({
  title,
  outcome,
  next,
  onAgain,
  onLeave,
}: {
  title: string;
  outcome: string;
  next: ReactNode;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <TopBar pinned title={title} onBack={onLeave} />
      <main
        className="drill drill--done"
        // The second half of a double press on the last answer is not a press here.
        onClickCapture={(event) => {
          if (event.detail > 1) event.stopPropagation();
        }}
      >
        <h2 ref={heading} tabIndex={-1}>
          {outcome}
        </h2>
        <button type="button" className="button button--primary" onClick={onAgain}>
          Again
        </button>
        {next}
      </main>
    </>
  );
}

export interface DrillAnswer {
  readonly name: string;
  /** The digits that give this answer from the keyboard. */
  readonly keys: string;
}

/** The questions of a round: each leaves once answered, and comes back after a miss. */
export function useQuestions<T>(
  /** The questions of a round, in the order to ask them. */
  deal: (random: Random) => readonly T[],
  onDone: () => void,
) {
  const [random] = useState(() => createRandom(newSeed()));
  /** The first is the one being asked. */
  const [left, setLeft] = useState(() => deal(random));
  /** The wrong answer given, until the player continues. */
  const [wrong, setWrong] = useState<string | null>(null);

  // A key held down must not answer the next question or skip the correction.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat && event.key === 'Enter') event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return {
    asked: left[0]!,
    count: left.length,
    wrong,
    answer: (given: string, right: string) => {
      if (given !== right) setWrong(given);
      else if (left.length === 1) onDone();
      else setLeft(left.slice(1));
    },
    goOn: () => {
      setLeft(askAgain(left, random));
      setWrong(null);
    },
  };
}

/** The top of a round, with how many questions are left. */
export function RoundHead({
  title,
  count,
  back = 'Back',
  onLeave,
}: {
  title: string;
  count: number;
  /** The name of the arrow. */
  back?: string;
  onLeave: () => void;
}) {
  return (
    <TopBar
      pinned
      back={back}
      title={title}
      onBack={onLeave}
      status={
        <span className="bar__count" role="status">
          {count} left
        </span>
      }
    />
  );
}

/**
 * One question at a time, until each has been answered. Nothing here tells the
 * answer before it is given, and `show` must not either.
 */
export function DrillRound<T>({
  title,
  back,
  prompt,
  deal,
  answers,
  answerTo,
  show,
  correct,
  onDone,
  onLeave,
}: {
  title: string;
  /** The name of the arrow, where it does not lead back to the guide. */
  back?: string;
  prompt: string;
  deal: (random: Random) => readonly T[];
  answers: readonly DrillAnswer[];
  /** The name of the right answer. */
  answerTo: (question: T) => string;
  show: (question: T, missed: boolean) => ReactNode;
  /** What is said after a wrong answer. */
  correct: (question: T, wrong: string) => ReactNode;
  onDone: () => void;
  onLeave: () => void;
}) {
  const { asked, count, wrong, answer: give, goOn } = useQuestions(deal, onDone);
  /** The first digits of a longer answer. */
  const typed = useRef('');
  const missed = wrong !== null;

  const answer = (name: string) => {
    if (missed) return;
    typed.current = '';
    give(name, answerTo(asked));
  };

  const question = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (missed) next.current!.focus();
    else question.current!.focus({ preventScroll: true });
  }, [missed]);

  // The number keys answer, wherever the focus is.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || missed || event.ctrlKey || event.altKey || event.metaKey || !/^\d$/.test(event.key)) return;
      const startsAnswer = (keys: string) => answers.some((each) => each.keys.startsWith(keys));
      const keys = [typed.current + event.key, event.key].find(startsAnswer) ?? '';
      const chosen = answers.find((each) => each.keys === keys);
      if (chosen) answer(chosen.name);
      else typed.current = keys;
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <>
      <RoundHead title={title} back={back} count={count} onLeave={onLeave} />
      <main className="drill drill--round">
        <div className="drill__question">
          <div className="drill__asked">{show(asked, missed)}</div>
          <div className="drill__say">
            {missed ? (
              <>
                <p id="drill-answer">{correct(asked, wrong)}</p>
                <button
                  ref={next}
                  type="button"
                  className="button button--primary"
                  aria-describedby="drill-answer"
                  onClick={goOn}
                >
                  Continue
                </button>
              </>
            ) : (
              <h2 ref={question} tabIndex={-1}>
                {prompt}
              </h2>
            )}
          </div>
        </div>
        <div className="drill__answers" role="group" aria-label="Answers" data-count={answers.length}>
          {answers.map(({ name, keys }) => (
            <button
              key={name}
              type="button"
              className="button"
              disabled={missed}
              data-right={(missed && name === answerTo(asked)) || undefined}
              aria-keyshortcuts={keys.length === 1 ? keys : undefined}
              onClick={(event) => {
                // The second half of a double press is not an answer to the next question.
                if (event.detail < 2) answer(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </main>
    </>
  );
}
