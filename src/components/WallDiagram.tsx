import { useState, type CSSProperties } from 'react';
import { newSeed } from '../game/session';
import {
  BREAK_EXAMPLE_DICE,
  createRandom,
  DEAD_WALL_STACKS,
  DEAL_ROUNDS,
  DEAL_TAKE,
  rollDice,
  SEATS,
  SIDE_STACKS,
  STACK_TILES,
  totalOf,
  WALL_STEPS,
  wallAt,
  type Dice,
  type Take,
  type WallStack,
  type WallStep,
  type Wind,
} from '../rules';
import { SEAT_NAMES, TurnArrow } from './Wall';

/** A stack's width along the wall and depth across it, and a side's length. */
const WIDE = 15;
const DEEP = 34;
const LONG = SIDE_STACKS * WIDE;
const FAR = DEEP + LONG;
const MIDDLE = DEEP + LONG / 2;

const LAST = WALL_STEPS.length - 1;

/** Seen from above with East at the bottom: which sides run across, and which stand. */
const across = (side: Wind) => side === 'east' || side === 'west';

/** A point `along` a side from its owner's right end, `inside` the square from the wall's inner edge. */
function point(side: Wind, along: number, inside: number) {
  switch (side) {
    case 'east':
      return { x: FAR - along, y: FAR - inside };
    case 'south':
      return { x: FAR - inside, y: DEEP + along };
    case 'west':
      return { x: DEEP + along, y: DEEP + inside };
    case 'north':
      return { x: DEEP + inside, y: FAR - along };
  }
}

/** Where stacks `from` to `to` of a side lie, counted from its owner's right. */
function place(side: Wind, from: number, to = from) {
  const a = point(side, (from - 1) * WIDE, 0);
  const b = point(side, to * WIDE, -DEEP);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

/** Neighbouring stacks as one stretch on each side they lie on. */
function stretches(stacks: readonly WallStack[]) {
  return SEATS.flatMap((side) => {
    const on = stacks.filter((stack) => stack.side === side).map(({ fromRight }) => fromRight);
    return on.length === 0 ? [] : [{ side, from: Math.min(...on), to: Math.max(...on) }];
  });
}

/** Words beside the wall, centred at `along` on a side. `row` 1 stands further in, on sides that run across. */
function beside(side: Wind, along: number, row = 0) {
  const { x, y } = point(side, along, 8);
  if (!across(side)) return { x, y: y + 5, textAnchor: side === 'south' ? 'end' : 'start' } as const;
  return { x, y: side === 'east' ? y - row * 22 : y + 11 + row * 22, textAnchor: 'middle' } as const;
}

/** A player's name, and what they have counted or taken under it. */
function Name({ side, note, picked, aside }: { side: Wind; note: string; picked: boolean; aside: boolean }) {
  const { x, y, textAnchor } = beside(side, aside ? LONG - 40 : LONG / 2, 1);
  const top = side === 'east' ? y - 18 : across(side) ? y : y - 9;
  return (
    <text x={x} y={top} textAnchor={textAnchor} className={picked ? 'wall-map__accent' : undefined}>
      {SEAT_NAMES[side]}
      {note && (
        <tspan x={x} dy="18">
          {note}
        </tspan>
      )}
    </text>
  );
}

/** The pips of a die, on a grid from -1 to 1. */
function pips(value: number): [number, number][] {
  const all: [number, number][] = value % 2 === 1 ? [[0, 0]] : [];
  if (value >= 2) all.push([-1, -1], [1, 1]);
  if (value >= 4) all.push([1, -1], [-1, 1]);
  if (value === 6) all.push([-1, 0], [1, 0]);
  return all;
}

function DiceFaces({ dice }: { dice: Dice }) {
  return (
    <g className="wall-map__dice">
      {dice.map((value, at) => (
        <g key={at} transform={`translate(${MIDDLE + (at - 0.5) * 36} ${MIDDLE})`}>
          <g>
            <rect className="wall-map__die" x="-14" y="-14" width="28" height="28" rx="5" />
            {pips(value).map(([x, y]) => (
              <circle key={`${x}${y}`} className="wall-map__pip" cx={x * 7.5} cy={y * 7.5} r="2.8" />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}

/** The space tiles were taken from: two stacks, or the top or under half of one. It covers them. */
function Taken({ take, order }: { take: Take; order: number | undefined }) {
  const fresh = order !== undefined;
  return (
    <g
      className={`wall-map__take${take.tiles === 'stacks' ? '' : ' wall-map__take--single'}${fresh ? ' wall-map__take--new' : ''}`}
      style={{ '--order': order } as CSSProperties}
    >
      {stretches(take.stacks).map(({ side, from, to }) => {
        const all = place(side, from, to);
        const half = take.tiles !== 'stacks';
        const second = take.tiles === 'under';
        // The top tile is written above the one under it, or before it where the stack lies on its side.
        const box = !half
          ? all
          : across(side)
            ? { ...all, height: DEEP / 2, y: all.y + (second ? DEEP / 2 : 0) }
            : { ...all, width: DEEP / 2, x: all.x + (second ? DEEP / 2 : 0) };
        return (
          <g key={side}>
            <rect x={box.x + 1} y={box.y + 1} width={box.width - 2} height={box.height - 2} rx="2" />
            <text x={box.x + box.width / 2} y={box.y + box.height / 2}>
              {SEAT_NAMES[take.seat][0]}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function WallPicture({ dice, step }: { dice: Dice; step: WallStep }) {
  const roll = totalOf(dice);
  const { counts, side, breakAfter, dead, indicator, takes, held } = wallAt(roll, step);
  const same = (stack: WallStack, other?: WallStack) =>
    stack.side === other?.side && stack.fromRight === other.fromRight;
  const fresh = takes.filter((take) => take.step === step);
  // The dead wall is named on the side that has more of it.
  const [named] = stretches(dead).sort((a, b) => b.to - b.from - (a.to - a.from));

  // Next to the break and too long for its stretch, the name goes further in.
  const dodges = named?.side === side && named !== undefined && named.to * WIDE < 2 * DEAD_LABEL;

  const note = (seat: Wind) =>
    step === 'side' ? counts[seat].join(' · ') : held[seat] > 0 ? `${held[seat]} tiles` : '';
  const label = [
    `The wall from above. A roll of ${roll}`,
    side && !breakAfter && `${SEAT_NAMES[side]}'s side`,
    breakAfter && `Broken on ${SEAT_NAMES[breakAfter.side]}'s side after ${roll} stacks`,
    dead.length > 0 &&
    `Dead wall: ${stretches(dead)
      .map(({ side: on, from, to }) => `${to - from + 1} ${to === from ? 'stack' : 'stacks'} on ${SEAT_NAMES[on]}'s side`)
      .join(', ')}`,
    indicator && `Dora indicator ${indicator.faceUp ? 'face up' : 'still face down'}`,
    takes.length > 0 && SEATS.map((seat) => `${SEAT_NAMES[seat]} has ${held[seat]} tiles`).join(', '),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <svg className="wall-map" viewBox={`-2 -2 ${FAR + DEEP + 4} ${FAR + DEEP + 4}`} role="img" aria-label={`${label}.`}>
      {SEATS.flatMap((on) =>
        Array.from({ length: SIDE_STACKS }, (_, at) => {
          const stack = { side: on, fromRight: at + 1 };
          const { x, y, width, height } = place(on, stack.fromRight);
          const kind = indicator?.faceUp && same(stack, indicator.stack) ? 'shown' : dead.some((other) => same(stack, other)) ? 'dead' : 'live';
          return (
            <rect
              key={`${on}${at}`}
              className={`wall-map__stack wall-map__stack--${kind}`}
              x={x + 1}
              y={y + 1}
              width={width - 2}
              height={height - 2}
              rx="2"
            />
          );
        }),
      )}
      {takes.map((take, at) => (
        <Taken
          key={at}
          take={take}
          order={take.step === step ? fresh.indexOf(take) : undefined}
        />
      ))}
      {dead.map(({ side: on, fromRight }) => (
        <rect key={`${on}${fromRight}`} className="wall-map__ring" {...place(on, fromRight)} />
      ))}
      {indicator && !indicator.faceUp && <Mark stack={indicator.stack} />}
      {SEATS.map((seat) => (
        <Name
          key={seat}
          side={seat}
          note={note(seat)}
          picked={step === 'side' && seat === side}
          // On a standing side a break near the middle is marked where the name would be.
          aside={seat === breakAfter?.side && !across(seat) && roll > 6}
        />
      ))}
      {step === 'side' && side && (
        <>
          <TurnArrow x={MIDDLE} y={MIDDLE} r={40} />
          <rect className="wall-map__ring wall-map__ring--side" {...place(side, 1, SIDE_STACKS)} rx="3" />
        </>
      )}
      {step === 'break' && side && <Counted side={side} roll={roll} />}
      {breakAfter && <Break side={breakAfter.side} after={breakAfter.fromRight} />}
      {named && (
        <text className="wall-map__accent" {...beside(named.side, deadLabelAt(named), dodges ? 1 : 0)}>
          dead wall
        </text>
      )}
      <DiceFaces dice={dice} />
    </svg>
  );
}

/** Picks out a stack that is still face down. */
function Mark({ stack }: { stack: WallStack }) {
  const { x, y, width, height } = place(stack.side, stack.fromRight);
  return <circle className="wall-map__mark" cx={x + width / 2} cy={y + height / 2} r="4" />;
}

/** Half the length of the words "dead wall", kept clear of the corners. */
const DEAD_LABEL = 42;

function deadLabelAt({ side, from, to }: { side: Wind; from: number; to: number }) {
  const middle = ((from - 1 + to) / 2) * WIDE;
  return across(side) ? Math.min(Math.max(middle, DEAD_LABEL), LONG - DEAD_LABEL) : middle;
}

/** The stacks counted, with an arrow the way the count goes and the last number. */
function Counted({ side, roll }: { side: Wind; roll: number }) {
  const start = point(side, 3, -DEEP / 2);
  const end = point(side, roll * WIDE - 5, -DEEP / 2);
  const angle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
  return (
    <>
      <path className="wall-map__arrow" d={`M${start.x} ${start.y} L${end.x} ${end.y}`} />
      <path
        className="wall-map__arrow"
        transform={`translate(${end.x} ${end.y}) rotate(${angle})`}
        d="M-7 -5 L0 0 L-7 5"
      />
      <text {...beside(side, (roll * WIDE) / 2)}>{roll}</text>
    </>
  );
}

/** The break, named on the side of it where the deal starts. */
function Break({ side, after }: { side: Wind; after: number }) {
  const along = after * WIDE;
  const [out, inner] = [point(side, along, -DEEP - 2), point(side, along, across(side) ? 18 : 8)];
  const words = across(side)
    ? { ...beside(side, along + 6), textAnchor: side === 'east' ? 'end' : 'start' } as const
    : { ...beside(side, along), x: point(side, along, 14).x };
  return (
    <>
      <path className="wall-map__break" d={`M${out.x} ${out.y} L${inner.x} ${inner.y}`} />
      <text className="wall-map__accent" {...words}>
        break
      </text>
    </>
  );
}

/** From the dice to the end of the deal, one step at a time. It opens on a finished deal. */
export function WallDiagram() {
  const [random] = useState(() => createRandom(newSeed()));
  const [{ dice, rolls }, setRolled] = useState<{ dice: Dice; rolls: number }>({ dice: BREAK_EXAMPLE_DICE, rolls: 0 });
  const [step, setStep] = useState(LAST);
  const roll = totalOf(dice);
  const { side } = wallAt(roll, 'side');

  return (
    <div className="wall-diagram">
      <WallPicture key={rolls} dice={dice} step={WALL_STEPS[step]!} />
      <div className="wall-diagram__controls">
        {/* It stays where it is at the first step, so as not to drop the focus. */}
        <button
          type="button"
          className="button"
          aria-disabled={step === 0}
          onClick={() => setStep(Math.max(step - 1, 0))}
        >
          Back
        </button>
        <button type="button" className="button" onClick={() => setStep(step < LAST ? step + 1 : 0)}>
          {step < LAST ? 'Next' : 'Replay'}
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            setRolled({ dice: rollDice(random), rolls: rolls + 1 });
            setStep(0);
          }}
        >
          Roll again
        </button>
      </div>
      <ol className="basics__steps wall-diagram__steps">
        {[
          `East rolls two dice for a total of ${roll}.`,
          `Count ${roll} sides to the right starting with East as 1. The starting point is ${SEAT_NAMES[side!]}.`,
          `From ${SEAT_NAMES[side!]}'s own right, count ${roll} stacks. Break the wall there.`,
          `The ${DEAD_WALL_STACKS} stacks before the break are the dead wall. Note the third stack: this will be turned up after the deal to become the dora indicator.`,
          `East takes ${DEAL_TAKE} tiles from the first ${DEAL_TAKE / STACK_TILES} stacks, then South, West and North. Go round ${DEAL_ROUNDS} times.`,
          'From the next set of 4, each player takes one tile each, East first.',
          'East takes one more as their first draw. Now turn up the third stack of the dead wall: the dora indicator.',
        ].map((text, at) => (
          <li key={at} data-ahead={at > step || undefined} aria-current={at === step ? 'step' : undefined}>
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}
