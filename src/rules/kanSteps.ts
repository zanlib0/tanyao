/** What each kind of Kan does to the table and the dead wall, step by step. The guide shows it. */
import { EARLIER_DISCARDS, type Place, type TableView } from './calls';
import { parseTiles } from './notation';
import { INDICATOR_STACK, KAN_KIND_EXAMPLES, STACK_TILES, type Opponent } from './tablePlay';
import { kindIndex, type Tile, type TileKind } from './tiles';

export type KanKind = keyof typeof KAN_KIND_EXAMPLES;

export type KanStep = 'ready' | 'made' | 'replacement' | 'discarded' | 'indicator';

/** A closed Kan turns up its indicator at once, the others only after the discard. */
export const KAN_STEPS: Readonly<Record<KanKind, readonly KanStep[]>> = {
  closed: ['ready', 'made', 'indicator', 'replacement', 'discarded'],
  open: ['ready', 'made', 'replacement', 'discarded', 'indicator'],
  added: ['ready', 'made', 'replacement', 'discarded', 'indicator'],
};

/** Whose discard is in the finished Kan: nobody's in a closed one. */
export const kanSources = (kan: KanKind): readonly Opponent[] =>
  kan === 'closed' ? [] : ['left', 'across', 'right'];

/** The ten tiles beside the Kan, its replacement tile, and what is discarded then. */
export const KAN_HAND_EXAMPLE: { hand: string; replacement: TileKind; discard: TileKind } = {
  hand: '234567m33p2s4z',
  replacement: '3s',
  discard: '4z',
};

/** The dead wall stack by stack from the break, each its top tile and the one under it. */
const DEAD_WALL = ['3s8m', '1s5p', '3p9m', '9s2p', '1z8s', '4m2z', '7p1m'];
/** The last stack of the wall still to be drawn, beside it. */
const LAST_STACK = '8p3z';

export interface KanDeadWall {
  /** From the break, each its top tile first. */
  readonly stacks: readonly { readonly top?: Tile; readonly under: Tile }[];
  /** The last tile of the wall, once it belongs to the dead wall. */
  readonly joined?: Tile;
  /** The last stack of the wall still to be drawn. */
  readonly rest: { readonly top: Tile; readonly under?: Tile };
  /** The dora indicators face up. */
  readonly indicators: readonly Tile[];
}

/** The table at one step of an example Kan. A tile keeps its id from step to step. */
export function kanTable(kan: KanKind, from: Opponent, step: KanStep): TableView & { dead: KanDeadWall } {
  const steps = KAN_STEPS[kan];
  const done = (other: KanStep) => steps.indexOf(other) <= steps.indexOf(step);
  let id = 0;
  const row = (notation: string): Tile[] => parseTiles(notation).map((kind) => ({ id: id++, kind }));
  const inOrder = (tiles: readonly Tile[]) => [...tiles].sort((a, b) => kindIndex(a.kind) - kindIndex(b.kind));

  const rest = row(KAN_HAND_EXAMPLE.hand);
  const discards: Record<Place, Tile[]> = {
    you: row(EARLIER_DISCARDS.you),
    right: row(EARLIER_DISCARDS.right),
    across: row(EARLIER_DISCARDS.across),
    left: row(EARLIER_DISCARDS.left),
  };
  const stacks = DEAD_WALL.map((stack) => {
    const [top, under] = row(stack);
    return { top: top!, under: under! };
  });
  const [lastTop, last] = row(LAST_STACK);

  const made = done('made');
  const table: { -readonly [Part in keyof TableView]?: TableView[Part] } & { hand: readonly Tile[] } = { hand: rest };
  if (kan === 'closed') {
    const four = row(KAN_KIND_EXAMPLES.closed);
    if (made) table.closedKan = four;
    else Object.assign(table, { hand: [...rest, ...four.slice(0, -1)], drawn: four.at(-1) });
  } else if (kan === 'open') {
    const own = row(KAN_KIND_EXAMPLES.open.own);
    const [called] = row(KAN_KIND_EXAMPLES.open.called);
    if (made) table.group = { called: called!, own, from };
    else {
      discards[from].push(called!);
      Object.assign(table, { hand: [...rest, ...own], newest: called });
    }
  } else {
    const own = row(KAN_KIND_EXAMPLES.added.own);
    const [called] = row(KAN_KIND_EXAMPLES.added.called);
    const [fourth] = row(KAN_KIND_EXAMPLES.added.fourth);
    // The Pon was made a turn ago: everyone has discarded since.
    table.gapAt = discards[from].length - 1;
    table.group = { called: called!, own, from, ...(made && { added: fourth! }) };
    if (!made) table.drawn = fourth!;
  }

  const replaced = done('replacement');
  const replacement = stacks[0]!.top;
  if (done('discarded')) {
    const discard = rest.find(({ kind }) => kind === KAN_HAND_EXAMPLE.discard)!;
    table.hand = [...table.hand.filter((tile) => tile !== discard), replacement];
    discards.you.push(discard);
    table.newest = discard;
  } else if (replaced) {
    table.drawn = replacement;
  }

  return {
    ...table,
    hand: inOrder(table.hand),
    discards,
    misses: [],
    dead: {
      stacks: stacks.map(({ top, under }, at) => (at === 0 && replaced ? { under } : { top, under })),
      ...(replaced && { joined: last! }),
      rest: replaced ? { top: lastTop! } : { top: lastTop!, under: last! },
      indicators: stacks
        .slice(INDICATOR_STACK - 1, INDICATOR_STACK + Number(done('indicator')))
        .map(({ top }) => top),
    },
  };
}

/** How many tiles the dead wall holds. */
export const deadWallCount = ({ stacks, joined }: KanDeadWall): number =>
  stacks.reduce((count, { top }) => count + (top ? STACK_TILES : STACK_TILES - 1), 0) + Number(!!joined);

/** What a Kan does to the hand: a called group in it makes it open. */
export function kanHand(kan: KanKind): 'stays closed' | 'opens' | 'was open' {
  const open = (step: KanStep) => kanTable(kan, 'left', step).group !== undefined;
  if (!open('made')) return 'stays closed';
  return open('ready') ? 'was open' : 'opens';
}
