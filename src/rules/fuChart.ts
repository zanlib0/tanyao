/**
 * The fu guide: raw fu in the WWPT scan order, tile examples, and the
 * interactive triplet/Kan builder. Every amount comes from `fu.ts`.
 */
import type { StandardReading } from './analysis';
import { countFu, meldLine, waitLine } from './fu';
import { fuOfPiece, type FuPiece } from './fuDrill';
import { ROUND_WIND } from './levels';
import { parseTiles } from './notation';
import type { TileKind, Wind } from './tiles';

/** Fu rounds up in tens. */
const STEP = 10;

const meldFu = (type: 'triplet' | 'kan', tiles: string, { open = false, concealed = true } = {}) =>
  meldLine({ type, tiles: parseTiles(tiles), ...(open && { open }) }, concealed)!.fu;

const TRIPLET_START = meldFu('triplet', '555p', { open: true, concealed: false });

/** The raw-fu rule for a triplet or Kan: `start`, multiplied by each property that applies. */
export const TRIPLET_RULE = {
  start: TRIPLET_START,
  concealed: meldFu('triplet', '555p') / TRIPLET_START,
  outside: meldFu('triplet', '999p', { open: true, concealed: false }) / TRIPLET_START,
  kan: meldFu('kan', '5555p', { open: true, concealed: false }) / TRIPLET_START,
} as const;

/** `outside`: of 1, 9 or an honour. A triplet finished by ron is not concealed. */
export function tripletFu(is: { concealed: boolean; outside: boolean; kan: boolean }): number {
  return (['concealed', 'outside', 'kan'] as const).reduce(
    (fu, step) => (is[step] ? fu * TRIPLET_RULE[step] : fu),
    TRIPLET_RULE.start as number,
  );
}

/** Toggle state of the interactive triplet/Kan builder. */
export interface TripletBuilderState {
  readonly closed: boolean;
  readonly outside: boolean;
  readonly kan: boolean;
}

export interface TripletBuilderStep {
  readonly id: 'start' | 'closed' | 'outside' | 'kan';
  readonly label: string;
  readonly factor: number;
  readonly active: boolean;
  readonly value: number;
}

export interface TripletBuilderResult {
  readonly piece: FuPiece;
  readonly fu: number;
  readonly reason: string;
  readonly steps: readonly TripletBuilderStep[];
  readonly equation: string;
}

/** Default first state of the builder: open simple triplet (base 2 fu, nothing doubled yet). */
export const DEFAULT_TRIPLET_BUILDER: TripletBuilderState = {
  closed: false,
  outside: false,
  kan: false,
};

/** Representative tiles for the builder: 5 of dots (simple) and 9 of dots (terminal). */
const BUILDER_TILES = { simple: '5p', outside: '9p' } as const;

/** Live tiles and `2 -> ×2 -> ×2 -> ×4` calculation for the triplet/Kan builder. */
export function tripletFuBuilder({ closed, outside, kan }: TripletBuilderState): TripletBuilderResult {
  const kind: TileKind = outside ? BUILDER_TILES.outside : BUILDER_TILES.simple;
  const type = kan ? 'kan' : 'triplet';
  const piece: FuPiece = {
    type,
    tiles: Array<TileKind>(kan ? 4 : 3).fill(kind),
    ...(closed ? { won: 'self-draw' as const } : { open: true as const, from: 'left' as const }),
  };
  const { fu, reason } = fuOfPiece(piece);

  const afterStart = TRIPLET_RULE.start;
  const afterClosed = afterStart * (closed ? TRIPLET_RULE.concealed : 1);
  const afterOutside = afterClosed * (outside ? TRIPLET_RULE.outside : 1);
  const afterKan = afterOutside * (kan ? TRIPLET_RULE.kan : 1);

  const steps: readonly TripletBuilderStep[] = [
    { id: 'start', label: 'Start', factor: TRIPLET_RULE.start, active: true, value: afterStart },
    { id: 'closed', label: 'Closed', factor: TRIPLET_RULE.concealed, active: closed, value: afterClosed },
    { id: 'outside', label: '1, 9 or honour', factor: TRIPLET_RULE.outside, active: outside, value: afterOutside },
    { id: 'kan', label: 'Kan', factor: TRIPLET_RULE.kan, active: kan, value: afterKan },
  ];

  const activeFactors = steps.filter((step) => step.active).map((step) => step.factor);
  const equation =
    activeFactors.length > 1 ? `${activeFactors.join(' × ')} = ${fu} fu` : `${fu} fu`;

  return { piece, fu, reason, steps, equation };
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
  return countFu(
    { ...reading, completes: waitsOnPair ? 'pair' : melds.length - 1 },
    winning,
    { selfDrawn, seat: 'south' },
    pinfu,
  );
}

const EXAMPLE_GROUPS = ['555z', '234m', '678p', '345s'] as const;
const example = (selfDrawn: boolean) => count(EXAMPLE_GROUPS, '5p', '5p', selfDrawn, { waitsOnPair: true });
/** Nothing but sequences, a plain pair and a two-sided wait. */
const bare = (selfDrawn: boolean, how: { pinfu?: boolean; open?: boolean }) =>
  count(['234m', '567m', '789s', '345p'], '2p', '5p', selfDrawn, how).total;

// The first two lines of a count are the base, and what the way of winning adds.
const [baseLine, tsumoLine] = example(true).lines;
const [, closedRonLine] = example(false).lines;
// An open ron with a triplet adds no win fu: only base + triplet appear.
const openRonWinFu = count(['222p', '234m', '678p', '345s'], '5p', '2m', false, { open: true }).lines
  .filter(({ reason }) => /ron|tsumo/i.test(reason))
  .reduce((sum, { fu }) => sum + fu, 0);

const pairPiece = (tiles: string, seat: Wind): FuPiece => ({ type: 'pair', tiles: parseTiles(tiles), seat });

export interface WaitExample {
  readonly name: string;
  readonly detail: string;
  readonly fu: number;
  /** Held groups before the winning tile. Most waits have one; two-pair has two pairs. */
  readonly groups: readonly (readonly TileKind[])[];
  readonly winning: TileKind;
}

export interface PairExample {
  readonly name: string;
  readonly detail: string;
  readonly piece: FuPiece;
  readonly fu: number;
}

const waitExample = (name: string, detail: string, held: string, winning: TileKind): WaitExample => {
  const tiles = parseTiles(held);
  return {
    name,
    detail,
    fu: fuOfPiece({ type: 'wait', tiles, winning }).fu,
    groups: [tiles],
    winning,
  };
};

// Two-pair wait: winning tile completes one of two pairs into a triplet.
const twoPairWaitFu =
  waitLine(
    {
      shape: 'standard',
      melds: [
        { type: 'triplet', tiles: parseTiles('444s') },
        { type: 'sequence', tiles: parseTiles('234m') },
        { type: 'sequence', tiles: parseTiles('567m') },
        { type: 'sequence', tiles: parseTiles('345p') },
      ],
      pair: '9p',
      completes: 0,
    },
    '4s',
  )?.fu ?? 0;

const pairExample = (name: string, detail: string, tiles: string, seat: Wind): PairExample => {
  const piece = pairPiece(tiles, seat);
  return { name, detail, piece, fu: fuOfPiece(piece).fu };
};

/** Every amount and tile example on `/fu`, in raw fu. */
export const FU_CHART = {
  /** Flat total for Seven Pairs, never rounded. */
  sevenPairs: countFu({ shape: 'seven-pairs', pairs: [] }, '1m', { selfDrawn: true }, false).total,
  /** Starting fu for every standard 4-groups + 1-pair hand. */
  base: baseLine!.fu,
  step: STEP,
  /** Minimum total for any standard hand other than Pinfu tsumo. */
  floor: bare(false, { open: true }),
  win: {
    closedRon: closedRonLine!.fu,
    tsumo: tsumoLine!.fu,
    openRon: openRonWinFu,
    pinfuTsumo: bare(true, { pinfu: true }),
    pinfuRon: bare(false, { pinfu: true }),
  },
  wait: {
    oneKind: fuOfPiece({ type: 'wait', tiles: parseTiles('46p'), winning: '5p' }).fu,
    multiKind: fuOfPiece({ type: 'wait', tiles: parseTiles('45p'), winning: '6p' }).fu,
  },
  pair: {
    one: fuOfPiece(pairPiece('77z', ROUND_WIND)).fu,
    both: fuOfPiece(pairPiece('11z', ROUND_WIND)).fu,
    other: fuOfPiece(pairPiece('99p', 'south')).fu,
  },
  triplet: TRIPLET_RULE,
  waitExamples: {
    oneKind: [
      waitExample('Gap', 'only 5', '46p', '5p'),
      waitExample('Edge', 'only 3, or 7 on 8-9', '12p', '3p'),
      waitExample('Pair', 'only 5', '5p', '5p'),
    ] as readonly WaitExample[],
    multiKind: [
      waitExample('Two-sided', '3 or 6', '45p', '6p'),
      {
        name: 'Two-pair',
        detail: '4 or 9',
        fu: twoPairWaitFu,
        groups: [parseTiles('44s'), parseTiles('99p')],
        winning: '4s' as TileKind,
      },
    ] as readonly WaitExample[],
  },
  pairExamples: [
    pairExample('Dragon', 'White, Green or Red', '77z', 'south'),
    pairExample('Seat or prevalent wind', 'e.g. East in an East round', '11z', 'south'),
    pairExample('Both seat and prevalent wind', 'East as East', '11z', ROUND_WIND),
    pairExample('Any other pair', 'numbers (even 1s and 9s) or other winds', '99p', 'south'),
  ] as readonly PairExample[],
} as const;

/** The worked example's tiles as held, won by closed tsumo on the pair. */
const EXAMPLE_TRIPLET: FuPiece = { type: 'triplet', tiles: parseTiles(EXAMPLE_GROUPS[0]), won: 'self-draw' };
const EXAMPLE_WAIT: FuPiece = { type: 'wait', tiles: parseTiles('5p'), winning: '5p' };

const exampleCount = example(true);
const exampleFu = {
  win: FU_CHART.win.tsumo,
  wait: fuOfPiece(EXAMPLE_WAIT).fu,
  pair: fuOfPiece(pairPiece('55p', 'south')).fu,
  triplets: fuOfPiece(EXAMPLE_TRIPLET).fu,
};

/** The worked example, in raw fu following the Win -> Wait -> Pair -> Triplets order. */
export const CHART_EXAMPLE = {
  pieces: [
    EXAMPLE_TRIPLET,
    ...EXAMPLE_GROUPS.slice(1).map((tiles): FuPiece => ({ type: 'sequence', tiles: parseTiles(tiles) })),
    EXAMPLE_WAIT,
  ],
  base: FU_CHART.base,
  fu: exampleFu,
  /** The triplet's fu after each step of the rule: start, closed, and honour. */
  triplet: [
    tripletFu({ concealed: false, outside: false, kan: false }),
    tripletFu({ concealed: true, outside: false, kan: false }),
    tripletFu({ concealed: true, outside: true, kan: false }),
  ],
  sum: exampleCount.sum,
  total: exampleCount.total,
};
