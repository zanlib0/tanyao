/**
 * The fu guide's flowchart: a hand counted on fingers. Every amount is taken from `fu.ts`,
 * but for the rule for triplets and Kans, which the tests hold to it.
 */
import type { StandardReading } from './analysis';
import { basePoints, countFu, LIMITS } from './fu';
import { fuOfPiece, type FuPiece } from './fuDrill';
import { ROUND_WIND } from './levels';
import { parseTiles } from './notation';
import type { TileKind } from './tiles';

export const FU_PER_FINGER = 2;
/** Fu goes up in tens. */
const STEP = 10;
export const FINGERS_PER_STEP = STEP / FU_PER_FINGER;

export const fingersOf = (piece: FuPiece) => fuOfPiece(piece).fu / FU_PER_FINGER;

/** The fingers of a triplet or Kan: `start`, multiplied by each of the others that fits. */
export const TRIPLET_RULE = { start: 1, concealed: 2, outside: 2, kan: 4 } as const;

/** `outside`: of 1, 9 or an honour. A triplet finished by Ron is not concealed. */
export function tripletFingers(is: { concealed: boolean; outside: boolean; kan: boolean }) {
  return (['concealed', 'outside', 'kan'] as const).reduce(
    (fingers, step) => (is[step] ? fingers * TRIPLET_RULE[step] : fingers),
    TRIPLET_RULE.start as number,
  );
}

/** Four groups and a pair, won on `winning`, with the seat South. `open`: the first group is called. */
function count(
  melds: readonly string[],
  pair: TileKind,
  winning: TileKind,
  selfDrawn: boolean,
  { pinfu = false, open = false, waitsOnPair = false } = {},
) {
  const reading: StandardReading = {
    shape: 'standard',
    melds: melds.map((tiles, index) => ({
      type: new Set(parseTiles(tiles)).size === 1 ? 'triplet' : 'sequence',
      tiles: parseTiles(tiles),
      ...(open && index === 0 && { open }),
    })),
    pair,
  };
  return countFu({ ...reading, completes: waitsOnPair ? 'pair' : melds.length - 1 }, winning, { selfDrawn, seat: 'south' }, pinfu);
}

const EXAMPLE_GROUPS = ['555z', '234m', '678p', '345s'] as const;
const example = (selfDrawn: boolean) => count(EXAMPLE_GROUPS, '5p', '5p', selfDrawn, { waitsOnPair: true });
/** Nothing but sequences, a plain pair and a two-sided wait. */
const bare = (selfDrawn: boolean, how: { pinfu?: boolean; open?: boolean }) =>
  count(['234m', '567m', '789s', '345p'], '2p', '5p', selfDrawn, how).total;

// The first two lines of a count are the base, and what the way of winning adds.
const [base, selfDraw] = example(true).lines;
const [, closedRon] = example(false).lines;

const triplet = (tiles: string, winning?: TileKind): FuPiece => ({
  type: 'triplet',
  tiles: parseTiles(tiles),
  won: 'ron',
  winning,
});
const kan = (tiles: string): FuPiece => ({ type: 'kan', tiles: parseTiles(tiles) });
const called = (piece: FuPiece): FuPiece => ({ ...piece, open: true });

/** A piece for each explanation on the chart. */
export const CHART_PIECES = {
  open: called({ type: 'triplet', tiles: parseTiles('555p') }),
  concealed: triplet('555p'),
  outside: triplet('999p'),
  kan: kan('9999p'),
  dragons: { type: 'pair', tiles: parseTiles('77z'), seat: 'south' },
  bothWinds: { type: 'pair', tiles: parseTiles('11z'), seat: ROUND_WIND },
  middle: { type: 'wait', tiles: parseTiles('46p'), winning: '5p' },
  edge: { type: 'wait', tiles: parseTiles('12s'), winning: '3s' },
  single: { type: 'wait', tiles: parseTiles('8m'), winning: '8m' },
} as const satisfies Record<string, FuPiece>;

/** Every amount on the chart. */
export const FU_CHART = {
  /** In fu. */
  sevenPairs: countFu({ shape: 'seven-pairs', pairs: [] }, '1m', { selfDrawn: true }, false).total,
  /** In fu, whatever the fingers say. */
  exceptions: {
    pinfuTsumo: bare(true, { pinfu: true }),
    openRon: bare(false, { open: true }),
  },
  /** Where the count starts: closed and won by Ron, or anything else. */
  from: { closedRon: base!.fu + closedRon!.fu, other: base!.fu },
  step: STEP,
  /** The fingers of triplets and Kans. */
  triplet: TRIPLET_RULE,
  pair: { one: fingersOf(CHART_PIECES.dragons), both: fingersOf(CHART_PIECES.bothWinds) },
  wait: fingersOf(CHART_PIECES.middle),
  selfDraw: selfDraw!.fu / FU_PER_FINGER,
} as const;

/** The end of the chart: the hands started counting on, each worth ten. */
export const stepsFor = (fingers: number) => Math.ceil(fingers / FINGERS_PER_STEP);

const limitHan = LIMITS.find(({ limit }) => limit === 'mangan')!.han;

/** When to stop counting: from `limitHan` fu change nothing, and one han below it from `fu`. */
export const FU_STOPS = {
  limitHan,
  fu: [20, 30, 40, 50, 60, 70].find((fu) => basePoints(fu, limitHan - 1, 0).limit)!,
} as const;

/** The example's tiles as they were held, won by self-draw on the pair. */
const EXAMPLE_TRIPLET: FuPiece = { type: 'triplet', tiles: parseTiles(EXAMPLE_GROUPS[0]), won: 'self-draw' };
const EXAMPLE_WAIT: FuPiece = { type: 'wait', tiles: parseTiles('5p'), winning: '5p' };

const exampleFingers = {
  win: FU_CHART.selfDraw,
  wait: fingersOf(EXAMPLE_WAIT),
  pair: fingersOf({ type: 'pair', tiles: parseTiles('55p'), seat: 'south' }),
  triplets: fingersOf(EXAMPLE_TRIPLET),
};

/** The worked example, in the order of the chart. */
export const CHART_EXAMPLE = {
  pieces: [
    EXAMPLE_TRIPLET,
    ...EXAMPLE_GROUPS.slice(1).map((tiles): FuPiece => ({ type: 'sequence', tiles: parseTiles(tiles) })),
    EXAMPLE_WAIT,
  ],
  fingers: exampleFingers,
  /** The triplet's fingers after each step of the rule: the start, closed, and of an honour. */
  triplet: [
    tripletFingers({ concealed: false, outside: false, kan: false }),
    tripletFingers({ concealed: true, outside: false, kan: false }),
    tripletFingers({ concealed: true, outside: true, kan: false }),
  ],
  sum: Object.values(exampleFingers).reduce((sum, fingers) => sum + fingers, 0),
  total: example(true).total,
};
