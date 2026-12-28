import { useId, type ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { useExplanation } from '../components/useExplanation';
import {
  CHART_EXAMPLE,
  CHART_PIECES,
  FINGERS_PER_STEP,
  FU_CHART,
  FU_PER_FINGER,
  FU_STOPS,
  PINFU_PIECES,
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

const { triplets, pair, wait, pinfu, from, step, selfDraw, sevenPairs } = FU_CHART;

const EXPLANATIONS = {
  triplets: (
    <Pieces
      rows={[
        [CHART_PIECES.byRon, `Only one kind of tile fits: ${triplets.byRon[0]}. By Ron, not concealed.`],
        [CHART_PIECES.concealed, 'Concealed: double. No discard helped.'],
        [CHART_PIECES.outside, '1, 9, honour: double. Harder to use.'],
        [CHART_PIECES.kan, 'Kan: fourth tile, four times.'],
      ]}
    />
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
  wait: (
    <>
      <p>Only one kind of tile could finish that group.</p>
      <Pieces
        rows={[
          [CHART_PIECES.middle, 'The middle'],
          [CHART_PIECES.edge, 'The edge'],
          [CHART_PIECES.single, 'The pair'],
        ]}
      />
    </>
  ),
  pinfu: (
    <>
      <p>The name means “no fu”: nothing here was hard.</p>
      <span className="groups">
        {PINFU_PIECES.map((piece, index) => (
          <FuPieceTiles key={index} piece={piece} />
        ))}
      </span>
      <p>
        {pinfu.selfDraw} for winning, and Ron adds {pinfu.ron - pinfu.selfDraw} for a closed hand.
      </p>
    </>
  ),
  'self-draw': (
    <p>One more finger for finding the tile yourself. Pinfu gives it up and gets a han instead.</p>
  ),
  ron: <p>Starts {from.ron - from.selfDraw} higher, for keeping the hand closed.</p>,
  step: (
    <>
      <p>Fu goes up in tens, so a part-full hand counts as a full one.</p>
      <p className="fu-reasons__sum">
        <Hands fingers={7} /> 7 fingers: +{step * stepsFor(7)}
      </p>
    </>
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

function Chart() {
  const { open, chart, box, stepProps, buttonProps } = useExplanation<StepId>();
  const boxId = useId();
  const explained = (id: StepId, name: string, className: string, children: ReactNode) => (
    <div className={`fu-step ${className}`} data-open={open?.id === id || undefined} {...stepProps(id)}>
      <button
        type="button"
        className="fu-step__name"
        aria-expanded={open?.id === id}
        aria-describedby={open?.id === id ? boxId : undefined}
        {...buttonProps(id)}
      >
        {name}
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
          'triplets',
          'Triplets and Kans',
          'fu-raise__part',
          <table className="fu-amounts">
            <thead>
              <tr>
                <td />
                <th scope="col">2–8</th>
                <th scope="col">1, 9, honour</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Completed by Ron', triplets.byRon],
                  ['Concealed', triplets.concealed],
                  ['Closed Kan', triplets.kan],
                ] as const
              ).map(([name, amounts]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {amounts.map((fingers, index) => (
                    <td key={index}>{fingers}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>,
        )}
        {explained(
          'pair',
          'A valued pair',
          'fu-raise__part',
          <>
            <Amount name="Dragon, seat or round wind" fingers={pair.one} />
            <Amount name="Seat and round wind" fingers={pair.both} />
          </>,
        )}
        {explained('wait', 'An awkward wait', 'fu-raise__part', <Amount name="Middle, edge or pair" fingers={wait} />)}
        <div className="fu-raise__part">
          <Amount name="Sequences" fingers={0} />
        </div>
      </div>
      <Way to="down" />

      <p className="fu-ask">Any fingers up?</p>
      <Way to="across">no</Way>
      {explained(
        'pinfu',
        'Pinfu',
        'fu-end',
        <>
          <p>
            Self-draw <b>{pinfu.selfDraw}</b>
          </p>
          <p>
            Ron <b>{pinfu.ron}</b>
          </p>
        </>,
      )}
      <Way to="split">yes</Way>

      <div className="fu-starts">
        {explained(
          'self-draw',
          'Self-draw',
          'fu-box',
          <>
            <p>
              from <b>{from.selfDraw}</b>
            </p>
            <p>
              +{selfDraw} finger
            </p>
          </>,
        )}
        {explained(
          'ron',
          'Ron',
          'fu-box',
          <p>
            from <b>{from.ron}</b>
          </p>,
        )}
      </div>
      <Way to="join" />

      {explained('step', `+${step}`, 'fu-box fu-last', <p>for every five fingers, and for any left over</p>)}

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

function Example() {
  const { parts, fingers, total } = CHART_EXAMPLE;
  const steps = Array.from({ length: stepsFor(fingers) }, () => step);
  return (
    <ul className="fu-example">
      {parts.map(({ what, piece, fingers }, index) => (
        <li key={index}>
          <FuPieceTiles piece={piece} />
          <span>{what}</span>
          <Hands fingers={fingers} />
          <b>{fingers}</b>
        </li>
      ))}
      <li>
        <span className="fu-example__own">Self-draw</span>
        <Hands fingers={selfDraw} />
        <b>{selfDraw}</b>
      </li>
      <li className="fu-example__total">
        <span className="fu-example__own">
          {fingers} fingers: {[from.selfDraw, ...steps].join(' + ')} = <b>{total} fu</b>
        </span>
      </li>
    </ul>
  );
}

/** How fu are counted on fingers, before a round and again after one. */
export function FuChart() {
  return (
    <div className="fu-guide">
      <section>
        <h2>Fu pays for what was hard</h2>
        <p>
          Count it on your fingers: one finger is {FU_PER_FINGER} fu, so five are {FU_PER_FINGER * 5}.
        </p>
        <p>
          Steps with <WhyMark /> tell you why.
        </p>
        <Chart />
      </section>
      <section>
        <h2>Example, by self-draw</h2>
        <Example />
      </section>
      <section>
        <h2>At the table</h2>
        <ul className="fu-tips">
          <li>
            Guess first. Without a Kan, most hands with fingers up are {from.selfDraw + step} by self-draw and{' '}
            {from.ron + step} by Ron. Count carefully if you pass five fingers.
          </li>
          <li>
            From {FU_STOPS.limitHan} han, fu changes nothing. At {FU_STOPS.limitHan - 1} han, stop once you reach{' '}
            {FU_STOPS.fu}.
          </li>
          <li>With a real set, some groups count a pair of both winds as 1 finger. Agree first.</li>
        </ul>
      </section>
    </div>
  );
}
