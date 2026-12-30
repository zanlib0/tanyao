import { Fragment, type ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { CHART_EXAMPLE, FINGERS_PER_STEP, FU_CHART, FU_PER_FINGER, stepsFor } from '../rules';

const { triplet, pair, wait, exceptions, from, step, selfDraw, sevenPairs } = FU_CHART;

/** How far up each finger of a hand reaches, from the thumb. */
const FINGER_TOPS = [8, 3, 1, 2.5, 6];

/** Hands with this many fingers up. A picture of the number beside it. */
function Hands({ fingers }: { fingers: number }) {
  return (
    <span className="fu-fingers" aria-hidden="true">
      {Array.from({ length: Math.max(1, stepsFor(fingers)) }, (_, hand) => (
        <svg key={hand} viewBox="0 0 24 20">
          {FINGER_TOPS.map((top, index) => {
            const up = hand * FINGERS_PER_STEP + index < fingers;
            const x = 2 + index * 5;
            return <path key={index} data-up={up || undefined} d={`M${x} 18V${up ? top + 1 : 16}`} />;
          })}
        </svg>
      ))}
    </span>
  );
}

/** The first letter stands out: it is what the mnemonic is for. */
function Initial({ children }: { children: string }) {
  return (
    <span>
      <b>{children[0]}</b>
      {children.slice(1)}
    </span>
  );
}

/** A question, and what a yes is worth. A no goes on down with nothing. */
function Ask({ children, yes }: { children: ReactNode; yes: ReactNode }) {
  return (
    <div className="fu-ask">
      <p className="fu-ask__question">{children}</p>
      <span className="fu-ask__yes">yes</span>
      <p className="fu-ask__worth">{yes}</p>
    </div>
  );
}

const Down = () => <span className="fu-down" aria-hidden="true" />;

/** One place to look. */
function Look({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li className="fu-look">
      <h3>
        <Initial>{name}</Initial>
      </h3>
      {children}
    </li>
  );
}

const worth = (fingers: number) => (
  <>
    <Hands fingers={fingers} /> <b>{fingers}</b>
  </>
);

function Chart() {
  const triplets = [
    { ask: 'Closed?', yes: 'double', by: triplet.concealed },
    { ask: 'Terminals or honours?', yes: 'double', by: triplet.outside },
    { ask: 'Kan?', yes: 'quadruple', by: triplet.kan },
  ];
  return (
    <ol className="fu-chart">
      <Look name="Win">
        <Ask yes={worth(0)}>Ron or Pinfu tsumo?</Ask>
        <Down />
        <Ask yes={worth(selfDraw)}>Non-Pinfu tsumo?</Ask>
      </Look>
      <Look name="Wait">
        <Ask yes={worth(0)}>Two-sided or two-pair wait?</Ask>
        <Down />
        <Ask yes={worth(wait)}>Closed, edge or single pair wait?</Ask>
      </Look>
      <Look name="Pair">
        <Ask yes={worth(pair.both)}>Wind that is both seat and prevalent?</Ask>
        <Down />
        <Ask yes={worth(pair.one)}>Dragon, seat wind or prevalent wind?</Ask>
      </Look>
      <Look name="Triplets">
        <div className="fu-nested">
          <p>
            For each triplet, start at <b>{triplet.start}</b>
          </p>
          {triplets.map(({ ask, yes, by }) => (
            <Fragment key={ask}>
              <Down />
              <Ask
                yes={
                  <>
                    {yes} <b>×{by}</b>
                  </>
                }
              >
                {ask}
              </Ask>
            </Fragment>
          ))}
        </div>
        <p className="fu-look__no">Common pitfalls: Kan = 4 tiles = 4 times the score. <Initial>Terminals</Initial> only score for <Initial>Triplets</Initial>, not pairs. Triplet completed by ron counts as open, even in a closed hand.</p>
      </Look>
      <li className="fu-look">
        <h3>Round up to 10</h3>
        <p>
          Five fingers is {FU_PER_FINGER * FINGERS_PER_STEP} fu, and you always round up. So every hand you start
          counting on adds {step}:
        </p>
        <ul className="fu-pair-of">
          {[1, 2].map((hands) => (
            <li key={hands}>
              {(hands - 1) * FINGERS_PER_STEP + 1}-{hands * FINGERS_PER_STEP} fingers <b>+{hands * step}</b>
            </li>
          ))}
        </ul>
      </li>
      <li className="fu-look">
        <h3>Add that to your starting point</h3>
        <ul className="fu-pair-of">
          <li>
            Closed ron <b>{from.closedRon}</b>
          </li>
          <li>
            Anything else <b>{from.other}</b>
          </li>
        </ul>
      </li>
    </ol>
  );
}

/** What Pinfu needs, and what to look for where a hand lacks it. */
const CHECKLIST = [
  ['All sequences', 'Triplets and kans'],
  ['A worthless pair', 'A valued pair'],
  ['A two-sided wait', 'A closed, edge or pair wait'],
] as const;

function Checklist() {
  return (
    <table className="fu-checklist">
      <thead>
        <tr>
          <th scope="col">Pinfu needs</th>
          <th scope="col">If broken, look for</th>
        </tr>
      </thead>
      <tbody>
        {CHECKLIST.map(([needs, broken]) => (
          <tr key={needs}>
            <td>{needs}</td>
            <td>{broken}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Example() {
  const { pieces, fingers, triplet, sum, total } = CHART_EXAMPLE;
  const rows = [
    { name: 'Win', count: fingers.win, up: fingers.win },
    { name: 'Wait', count: fingers.wait, up: fingers.wait },
    { name: 'Pair', count: fingers.pair, up: fingers.pair },
    { name: 'Triplets', count: triplet.join(' → '), up: fingers.triplets },
  ];
  return (
    <>
      <p>You win by closed tsumo with a closed triplet of White dragons and a pair wait on a 5:</p>
      <div className="groups">
        {pieces.map((piece, index) => (
          <FuPieceTiles key={index} piece={piece} />
        ))}
      </div>
      <ul className="fu-example">
        {rows.map(({ name, count, up }) => (
          <li key={name}>
            <span>
              <Initial>{name}</Initial>: {count}
            </span>
            <Hands fingers={up} />
          </li>
        ))}
      </ul>
      <p>
        That's {sum} fingers, so you've started a second hand: <span className="fu-total">
          {from.other} + {step * stepsFor(sum)} = <b>{total} fu</b>.
        </span>
      </p>
    </>
  );
}

/** How fu are counted on fingers, before the drills of it. */
export function FuChart() {
  return (
    <div className="fu-guide">
      <section>
        <h2>Pinfu is the checklist</h2>
        <p>
          At this point you should be familiar with the Pinfu yaku. Pinfu is the "no fu" hand, so its requirements are a checklist of everything that earns fu. Each way a hand fails Pinfu is a place to look:
        </p>
        <Checklist />
        <p>Add how you won, and you have a scan order:</p>
        <p>
          <Initial>Why</Initial> <Initial>Won't</Initial> <Initial>Pinfu</Initial> <Initial>Trigger?</Initial>
        </p>
        <ol className="fu-order">
          {['Win', 'Wait', 'Pair', 'Triplets'].map((name) => (
            <li key={name}>
              <Initial>{name}</Initial>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Count fingers, not fu</h2>
        <p>
          Since everything comes in {FU_PER_FINGER}s, make each {FU_PER_FINGER} fu one finger:
        </p>
        <Chart />
      </section>
      <section>
        <h2>Example</h2>
        <Example />
      </section>
      <section>
        <h2>The exceptions</h2>
        <ul className="fu-exceptions">
          <li>
            <b>Seven Pairs</b> is <strong>always</strong> {sevenPairs}. Don't count anything.
          </li>
          <li>
            <b>Pinfu tsumo:</b> {exceptions.pinfuTsumo} fu. The tsumo finger is waived, instead replaced by 1 han from the yaku, so the hand stays "no fu."
          </li>
          <li>
            <b>Open ron with zero fingers:</b> {exceptions.openRon} fu. This is a so-called "open Pinfu" hand, which is not a yaku, but it gets +2 fu that is rounded up to 30.
          </li>
        </ul>
      </section>
    </div>
  );
}
