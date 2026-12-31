import type { ReactNode } from 'react';
import { FuPieceTiles } from '../components/FuPieceTiles';
import { TripletFuDiagram } from '../components/TripletFuDiagram';
import { CHART_EXAMPLE, FU_CHART, type PairExample, type WaitExample } from '../rules';
import { Tile } from '../tiles/Tile';

const { sevenPairs, base, step, floor, win, wait, pair, triplet, waitExamples, pairExamples } = FU_CHART;

/** The first letter stands out: it is what the WWPT mnemonic is for. */
function Initial({ children }: { children: string }) {
  return (
    <span>
      <b>{children[0]}</b>
      {children.slice(1)}
    </span>
  );
}

/** One step of the raw-fu scan. */
function Step({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <li className="fu-look">
      <h3>{title}</h3>
      {children}
    </li>
  );
}

/** Real tiles for a wait example, with the winning tile set apart. */
function WaitTiles({ example: { groups, winning } }: { example: WaitExample }) {
  return (
    <span className="fu-piece">
      {groups.map((tiles, groupIndex) => (
        <span className="group" key={groupIndex}>
          {tiles.map((kind, tileIndex) => (
            <Tile key={tileIndex} kind={kind} tabIndex={-1} />
          ))}
        </span>
      ))}
      <Tile kind={winning} winning tabIndex={-1} />
    </span>
  );
}

function WaitList({ heading, examples }: { heading: string; examples: readonly WaitExample[] }) {
  return (
    <div className="fu-wait-group">
      <p className="fu-wait-group__heading">{heading}</p>
      <ul className="fu-tiles-list">
        {examples.map((example) => (
          <li key={example.name}>
            <WaitTiles example={example} />
            <span className="fu-tiles-list__text">
              <strong>{example.name}</strong>
              <span className="fu-tiles-list__detail">{example.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PairList({ examples }: { examples: readonly PairExample[] }) {
  return (
    <ul className="fu-tiles-list fu-tiles-list--scored">
      {examples.map(({ name, detail, piece, fu }) => (
        <li key={name}>
          <FuPieceTiles piece={piece} />
          <span className="fu-tiles-list__text">
            <strong>{name}</strong>
            <span className="fu-tiles-list__detail">{detail}</span>
          </span>
          <b className="fu-tiles-list__fu">+{fu}</b>
        </li>
      ))}
    </ul>
  );
}

function Steps() {
  return (
    <ol className="fu-chart">
      <Step title="Shape check">
        <ul className="fu-cases">
          <li>
            <span>
              <strong>Seven Pairs</strong> is not 4 groups and a pair, so stop here. Never rounded.
            </span>
            <b>{sevenPairs} fu</b>
          </li>
          <li>
            <span>
              <strong>4 groups and a pair:</strong> start at the base and scan in order below.
            </span>
            <b>{base} fu</b>
          </li>
        </ul>
      </Step>

      <Step title={<Initial>Win</Initial>}>
        <ul className="fu-cases">
          <li>
            <span>Closed ron</span>
            <b>+{win.closedRon}</b>
          </li>
          <li>
            <span>
              Tsumo
              <span className="fu-cases__detail">
                Waived only for Pinfu, so Pinfu stays "no fu" at {win.pinfuTsumo}.
              </span>
            </span>
            <b>+{win.tsumo}</b>
          </li>
          <li>
            <span>Open ron</span>
            <b>+{win.openRon}</b>
          </li>
        </ul>
      </Step>

      <Step title={<Initial>Wait</Initial>}>
        <p>
          Only one tile kind completes the wait: <b>+{wait.oneKind}</b>. Two or more kinds: <b>+{wait.multiKind}</b>.
        </p>
        <WaitList heading={`One tile kind (+${wait.oneKind} fu)`} examples={waitExamples.oneKind} />
        <WaitList heading={`Two or more kinds (+${wait.multiKind} fu)`} examples={waitExamples.multiKind} />
      </Step>

      <Step title={<Initial>Pair</Initial>}>
        <p>
          A valued pair adds <b>+{pair.one}</b> for each value it holds (<b>+{pair.both}</b> if both winds):
        </p>
        <PairList examples={pairExamples} />
      </Step>

      <Step
        title={
          <>
            <Initial>Triplets</Initial> &amp; Kans
          </>
        }
      >
        <p>
          Sequences add <b>0</b>. Every triplet or kan starts at <b>{triplet.start}</b> and multiplies for each harder
          property:
        </p>
        <ul className="fu-cases">
          <li>
            <span>Closed (not called and not completed by ron)</span>
            <b>×{triplet.concealed}</b>
          </li>
          <li>
            <span>Terminal (1 or 9) or honour</span>
            <b>×{triplet.outside}</b>
          </li>
          <li>
            <span>Kan (4 tiles)</span>
            <b>×{triplet.kan}</b>
          </li>
        </ul>
        <p className="fu-look__note">
          A triplet completed by ron counts as open, even in a closed hand. Terminals and honours double triplets and
          kans, not pairs.
        </p>
      </Step>

      <Step title={`Round up to ${step}`}>
        <p>
          Add everything to the {base} base, then round up to the next {step} (for example, 32 becomes 40).
        </p>
        <p>
          <strong>One floor:</strong> only <b>Pinfu tsumo</b> can be <b>{win.pinfuTsumo} fu</b>. Every other standard
          hand is at least <b>{floor} fu</b>.
        </p>
        <p className="fu-look__note">
          Pinfu ron reaches {win.pinfuRon} naturally ({base} + {win.closedRon} = {win.pinfuRon}). An open hand with
          nothing else ("open Pinfu" ron) starts at {base} + {win.openRon} = {base}, and the floor raises it to{' '}
          {floor} fu.
        </p>
      </Step>
    </ol>
  );
}

/** What Pinfu needs, and what to look for where a hand lacks it. */
const CHECKLIST = [
  ['All sequences', 'Triplets and kans'],
  ['A worthless pair', 'A valued pair'],
  ['A two-sided wait', 'A gap, edge or pair wait'],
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
  const { pieces, base: start, fu, triplet: steps, sum, total } = CHART_EXAMPLE;
  const rows = [
    { name: 'Win', detail: 'tsumo', value: fu.win },
    { name: 'Wait', detail: 'pair wait on 5', value: fu.wait },
    { name: 'Pair', detail: 'not valued', value: fu.pair },
    {
      name: 'Triplets',
      detail: (
        <>
          closed White dragons <span className="fu-total">({steps.join(' → ')})</span>
        </>
      ),
      value: fu.triplets,
    },
  ];
  return (
    <>
      <p>
        You win by closed tsumo with a closed triplet of White dragons and a pair wait on a 5 (Seat South, prevalent
        East):
      </p>
      <div className="groups">
        {pieces.map((piece, index) => (
          <FuPieceTiles key={index} piece={piece} />
        ))}
      </div>
      <p>
        Not Seven Pairs, so start at <b>{start} fu</b> and scan in order:
      </p>
      <ul className="fu-example">
        {rows.map(({ name, detail, value }) => (
          <li key={name}>
            <span>
              <Initial>{name}</Initial>: {detail}
            </span>
            <b>+{value}</b>
          </li>
        ))}
      </ul>
      <p>
        {start} + {fu.win} + {fu.wait} + {fu.pair} + {fu.triplets} = {sum}, rounded up to{' '}
        <span className="fu-total">
          <b>{total} fu</b>.
        </span>
      </p>
    </>
  );
}

/** How fu are counted directly in raw fu, before the drills of it. */
export function FuChart() {
  return (
    <div className="fu-guide">
      <section>
        <h2>Pinfu is the checklist</h2>
        <p>
          Pinfu is the "no fu" hand, so its requirements are a checklist of everything that earns fu. Each way a hand
          breaks Pinfu is a place to look:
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
        <h2>Count fu in order</h2>
        <Steps />
      </section>
      <section>
        <h2>Build a triplet or kan</h2>
        <p>Toggle each property to see the tiles and how the fu multiply.</p>
        <TripletFuDiagram />
      </section>
      <section>
        <h2>Example</h2>
        <Example />
      </section>
    </div>
  );
}
