/** The fu guide's flowchart: a hand counted on fingers. Every amount is taken from `fu.ts`. */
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

/** Four groups and a pair, won on `winning`, with the seat South. `open`: the first group is called. */
function count(
  melds: readonly string[],
  pair: TileKind,
  winning: TileKind,
  selfDrawn: boolean,
  { pinfu = false, open = false } = {},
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
  return countFu({ ...reading, completes: melds.length - 1 }, winning, { selfDrawn, seat: 'south' }, pinfu);
}

const example = (selfDrawn: boolean) => count(['111m', '678m', '234s', '456p'], '7z', '5p', selfDrawn);
/** Nothing but sequences, a plain pair and a two-sided wait. */
const bare = (selfDrawn: boolean, how: { pinfu?: boolean; open?: boolean }) =>
  count(['234m', '567m', '789s', '345p'], '2p', '5p', selfDrawn, how).total;
const pinfu = (selfDrawn: boolean) => bare(selfDrawn, { pinfu: true });

// The first two lines of a count are the base, and what the way of winning adds.
const [base, selfDraw] = example(true).lines;
const [, closedRon] = example(false).lines;
// Open, a Ron adds nothing to the base.
const [openRon] = count(['111m', '678m', '234s', '456p'], '7z', '5p', false, { open: true }).lines;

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
  pinfu: { selfDraw: pinfu(true), ron: pinfu(false) },
  from: { selfDraw: base!.fu, ron: base!.fu + closedRon!.fu, openRon: openRon!.fu },
  /** An open hand with no fingers up, however it is won. */
  openBare: bare(false, { open: true }),
  step: STEP,
  /** In fingers: of 2 to 8, and of 1, 9 or an honour. */
  triplets: {
    /** Pon, or completed by Ron: the same amounts. */
    open: [fingersOf(CHART_PIECES.open), fingersOf(triplet('99p', '9p'))],
    concealed: [fingersOf(CHART_PIECES.concealed), fingersOf(CHART_PIECES.outside)],
    openKan: [fingersOf(called(kan('5555p'))), fingersOf(called(CHART_PIECES.kan))],
    kan: [fingersOf(kan('5555p')), fingersOf(CHART_PIECES.kan)],
  },
  pair: { one: fingersOf(CHART_PIECES.dragons), both: fingersOf(CHART_PIECES.bothWinds) },
  wait: fingersOf(CHART_PIECES.middle),
  selfDraw: selfDraw!.fu / FU_PER_FINGER,
} as const;

/** The end of the chart: ten for every five fingers, and for any left over. */
export const stepsFor = (fingers: number) => Math.ceil(fingers / FINGERS_PER_STEP);

const limitHan = LIMITS.find(({ limit }) => limit === 'mangan')!.han;

/** When to stop counting: from `limitHan` fu change nothing, and one han below it from `fu`. */
export const FU_STOPS = {
  limitHan,
  fu: [20, 30, 40, 50, 60, 70].find((fu) => basePoints(fu, limitHan - 1, 0).limit)!,
} as const;

/** The tiles of Pinfu, won on a two-sided wait. */
export const PINFU_PIECES: readonly FuPiece[] = [
  { type: 'sequence', tiles: parseTiles('234m') },
  { type: 'sequence', tiles: parseTiles('567m') },
  { type: 'sequence', tiles: parseTiles('789s') },
  { type: 'pair', tiles: parseTiles('22p') },
  { type: 'wait', tiles: parseTiles('34p'), winning: '5p' },
];

const EXAMPLE_PARTS: readonly { readonly what: string; readonly piece: FuPiece }[] = [
  { what: 'Concealed triplet', piece: { type: 'triplet', tiles: parseTiles('111m'), won: 'self-draw' } },
  { what: 'Sequence', piece: { type: 'sequence', tiles: parseTiles('678m') } },
  { what: 'Sequence', piece: { type: 'sequence', tiles: parseTiles('234s') } },
  { what: 'Won on the middle tile', piece: CHART_PIECES.middle },
  { what: 'Dragon pair', piece: CHART_PIECES.dragons },
];

const parts = EXAMPLE_PARTS.map((part) => ({ ...part, fingers: fingersOf(part.piece) }));

/** The worked example, a self-draw, group by group. */
export const CHART_EXAMPLE = {
  parts,
  fingers: parts.reduce((sum, part) => sum + part.fingers, FU_CHART.selfDraw),
  total: example(true).total,
};
