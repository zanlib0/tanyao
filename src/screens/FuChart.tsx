import { Fragment, useId, type ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { useExplanation } from '../components/useExplanation';
import {
  CHART_EXAMPLE,
  CHART_PIECES,
  FINGERS_PER_STEP,
  FU_CHART,
  FU_PER_FINGER,
  FU_STOPS,
  stepsFor,
  type FuPiece,
} from '../rules';

/** Marks a step that explains itself. */
function WhyMark() {
  return (
    <svg className="fu-why" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" />
      <path d="M7.4 7.9a2.6 2.6 0 1 1 3.8 2.3c-.8.45-1.2.9-1.2 1.8M10 14.4v.2" />
    </svg>
  );
}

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

function Pieces({ rows }: { rows: readonly (readonly [piece: FuPiece, why: ReactNode])[] }) {
  return (
    <ul className="fu-reasons">
      {rows.map(([piece, why], index) => (
        <li key={index}>
          <FuPieceTiles piece={piece} />
          <span>{why}</span>
        </li>
      ))}
    </ul>
  );
}

const { triplet, pair, wait, exceptions, from, step, selfDraw, sevenPairs } = FU_CHART;

/** Why each place to look earns what it does. */
const EXPLANATIONS = {
  win: <p>You found the winning tile yourself.</p>,
  wait: (
    <>
      <p>Only one kind of tile fits there.</p>
      <Pieces
        rows={[
          [CHART_PIECES.middle, 'Closed: the middle'],
          [CHART_PIECES.edge, 'Edge: 3 or 7'],
          [CHART_PIECES.single, 'Pair: its other half'],
        ]}
      />
    </>
  ),
  pair: (
    <>
      <p>One more tile would have made a yaku.</p>
      <Pieces
        rows={[
          [CHART_PIECES.dragons, 'Dragons, your seat wind or the round wind.'],
          [CHART_PIECES.bothWinds, 'Your seat and the round: two yaku.'],
        ]}
      />
    </>
  ),
  triplets: (
    <Pieces
      rows={[
        [CHART_PIECES.open, 'Open: Pon or Ron made it'],
        [CHART_PIECES.concealed, 'Closed: no discard helped'],
        [CHART_PIECES.outside, '1, 9, honour: hard to use'],
        [CHART_PIECES.kan, 'Kan: 4 tiles, 4 times'],
      ]}
    />
  ),
} as const;

type StepId = keyof typeof EXPLANATIONS;

/** A line to the next step. */
function Way({ to, children }: { to: 'down' | 'across' | 'split' | 'join'; children?: ReactNode }) {
  return (
    <div className={`fu-way fu-way--${to}`}>
      <span>{children}</span>
    </div>
  );
}

/** What a hand adds, in fingers. */
function Amount({ name, fingers }: { name: string; fingers: number }) {
  return (
    <p className="fu-amount">
      <span>{name}</span> <b>{fingers}</b>
    </p>
  );
}

/** A chart in the chart: what a triplet or Kan is multiplied by, one question after another. */
function TripletChart() {
  const questions = [
    { ask: 'Closed, not by Ron?', by: triplet.concealed },
    { ask: '1, 9 or honour?', by: triplet.outside },
    { ask: 'Kan?', by: triplet.kan },
  ];
  return (
    <div className="fu-nested">
      <p className="fu-nested__start">
        Start at <b>{triplet.start}</b>
      </p>
      {questions.map(({ ask, by }) => (
        <Fragment key={ask}>
          <Way to="down" />
          <p className="fu-ask">{ask}</p>
          <Way to="across">yes</Way>
          <p className="fu-nested__by">
            <b>×{by}</b>
          </p>
        </Fragment>
      ))}
    </div>
  );
}

/** The first letter stands out: it is a word of the mnemonic. */
function Initial({ children }: { children: string }) {
  return (
    <span>
      <b>{children[0]}</b>
      {children.slice(1)}
    </span>
  );
}

function Chart() {
  const { open, chart, box, stepProps, buttonProps } = useExplanation<StepId>();
  const boxId = useId();
  const explained = (id: StepId, name: string, children: ReactNode) => (
    <div className="fu-step fu-raise__part" data-open={open?.id === id || undefined} {...stepProps(id)}>
      <button
        type="button"
        className="fu-step__name"
        aria-expanded={open?.id === id}
        aria-describedby={open?.id === id ? boxId : undefined}
        {...buttonProps(id)}
      >
        <Initial>{name}</Initial>
        <WhyMark />
      </button>
      {children}
    </div>
  );

  return (
    <div className="fu-chart" ref={chart}>
      <p className="fu-ask">Seven Pairs?</p>
      <Way to="across">yes</Way>
      <p className="fu-end">
        <b>{sevenPairs}</b> fu
      </p>
      <Way to="down">no</Way>

      <div className="fu-box fu-raise">
        <p className="fu-raise__title">Raise fingers for</p>
        {explained(
          'win',
          'Win',
          <>
            <Amount name="Tsumo" fingers={selfDraw} />
            <Amount name="Ron" fingers={0} />
          </>,
        )}
        {explained(
          'wait',
          'Wait',
          <>
            <Amount name="Closed, edge or pair" fingers={wait} />
            <Amount name="Two-sided or two-pair" fingers={0} />
          </>,
        )}
        {explained(
          'pair',
          'Pair',
          <>
            <Amount name="Dragon, seat or round wind" fingers={pair.one} />
            <Amount name="Both seat and round wind" fingers={pair.both} />
            <Amount name="Anything else" fingers={0} />
          </>,
        )}
        {explained('triplets', 'Triplets and Kans, each', <TripletChart />)}
      </div>
      <Way to="down" />

      <p className="fu-ask">Pinfu tsumo?</p>
      <Way to="across">yes</Way>
      <p className="fu-end">
        <b>{exceptions.pinfuTsumo}</b> fu
      </p>
      <Way to="down">no</Way>

      <p className="fu-ask">Open Ron, no fingers?</p>
      <Way to="across">yes</Way>
      <p className="fu-end">
        <b>{exceptions.openRon}</b> fu
      </p>
      <Way to="split">no</Way>

      <div className="fu-starts">
        <div className="fu-box fu-start">
          <p>Closed Ron</p>
          <p>
            from <b>{from.closedRon}</b>
          </p>
        </div>
        <div className="fu-box fu-start">
          <p>Anything else</p>
          <p>
            from <b>{from.other}</b>
          </p>
        </div>
      </div>
      <Way to="join" />

      <div className="fu-box fu-last">
        <p>
          <b>+{step}</b> for every hand you start counting on
        </p>
        {[1, 2].map((hands) => (
          <p className="fu-amount" key={hands}>
            <span>
              {(hands - 1) * FINGERS_PER_STEP + 1} to {hands * FINGERS_PER_STEP} fingers
            </span>{' '}
            <b>+{hands * step}</b>
          </p>
        ))}
      </div>

      {open && (
        <div
          ref={box}
          id={boxId}
          className="fu-explanation"
          data-by={open.by}
          // A press on it takes the focus from the step otherwise, which closes it.
          onMouseDown={(event) => event.preventDefault()}
        >
          {EXPLANATIONS[open.id]}
        </div>
      )}
    </div>
  );
}

/** What Pinfu needs, in the order of the chart, and what to look for where a hand lacks it. */
const CHECKLIST = [
  ['A two-sided wait', 'A closed, edge or pair wait'],
  ['A worthless pair', 'A valued pair'],
  ['All sequences', 'Triplets and Kans'],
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
    { name: 'Win', what: 'tsumo', up: fingers.win },
    { name: 'Wait', what: 'on the pair', up: fingers.wait },
    { name: 'Pair', what: '5s, worth nothing', up: fingers.pair },
    { name: 'Triplets', what: <>closed dragons, <span className="fu-example__sum">{triplet.join(' → ')}</span></>, up: fingers.triplets },
  ];
  return (
    <>
      <div className="groups">
        {pieces.map((piece, index) => (
          <FuPieceTiles key={index} piece={piece} />
        ))}
      </div>
      <ul className="fu-example">
        {rows.map(({ name, what, up }) => (
          <li key={name}>
            <span>
              <Initial>{name}</Initial>: {what}
            </span>
            <Hands fingers={up} />
            <b>{up}</b>
          </li>
        ))}
        <li className="fu-example__total">
          {sum} fingers start a second hand: {from.other} + {step * stepsFor(sum)} = <b className="fu-example__sum">{total} fu</b>
        </li>
      </ul>
    </>
  );
}

/** How fu are counted on fingers, before a round and again after one. */
export function FuChart() {
  return (
    <div className="fu-guide">
      <section>
        <h2>Pinfu is the checklist</h2>
        <p>Pinfu means “no fu”, so what it needs is a list of everything that earns fu.</p>
        <Checklist />
        <p>Add how you won, and you have the order to look in:</p>
        <p>
          <Initial>Why</Initial> <Initial>Won't</Initial> <Initial>Pinfu</Initial> <Initial>Trigger?</Initial>
        </p>
        <p>
          <Initial>Win</Initial>, <Initial>Wait</Initial>, <Initial>Pair</Initial>, <Initial>Triplets</Initial>.
        </p>
      </section>
      <section>
        <h2>Count fingers, not fu</h2>
        <p>
          Everything comes in {FU_PER_FINGER}s, so one finger is {FU_PER_FINGER} fu, and a full hand is{' '}
          {FU_PER_FINGER * FINGERS_PER_STEP}.
        </p>
        <p>
          Steps with <WhyMark /> tell you why.
        </p>
        <Chart />
      </section>
      <section>
        <h2>The exceptions</h2>
        <ul className="fu-tips">
          <li>
            Pinfu tsumo: {exceptions.pinfuTsumo} fu. The tsumo finger is waived, so the hand stays “no fu”.
          </li>
          <li>
            Open Ron with no fingers: {exceptions.openRon} fu. It looks like Pinfu, but an open hand can't have Pinfu,
            so it is bumped up instead.
          </li>
          <li>Seven Pairs: always {sevenPairs}. Don't count anything.</li>
          <li>A triplet completed by Ron counts as open, even in a closed hand.</li>
        </ul>
      </section>
      <section>
        <h2>Example</h2>
        <p>A closed hand, won by tsumo on the 5:</p>
        <Example />
      </section>
      <section>
        <h2>At the table</h2>
        <ul className="fu-tips">
          <li>
            Guess first. Without a Kan, most hands are {from.other + step}, or {from.closedRon + step} by closed Ron.
            Count carefully if you pass five fingers.
          </li>
          <li>
            From {FU_STOPS.limitHan} han, fu changes nothing. At {FU_STOPS.limitHan - 1} han, stop once you reach{' '}
            {FU_STOPS.fu}.
          </li>
        </ul>
      </section>
    </div>
  );
}
