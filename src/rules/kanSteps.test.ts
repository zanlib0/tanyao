import { expect, test } from 'vitest';
import type { TableView } from './calls';
import { usefulKinds } from './distance';
import { deadWallCount, KAN_STEPS, kanHand, kanSources, kanTable, type KanDeadWall, type KanKind } from './kanSteps';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { DEAD_WALL_STACKS, STACK_TILES, type Opponent } from './tablePlay';
import { COPIES_PER_KIND } from './tiles';

const riichi = getLevel('riichi');
const KANS = Object.keys(KAN_STEPS) as KanKind[];
const EXAMPLES = KANS.flatMap((kan) =>
  (kan === 'closed' ? (['left'] as const) : kanSources(kan)).map((from): [KanKind, Opponent] => [kan, from]),
);
type View = TableView & { dead: KanDeadWall };

const mine = ({ hand, drawn, closedKan, group }: View) => [
  ...hand,
  ...(drawn ? [drawn] : []),
  ...(closedKan ?? []),
  ...(group ? [group.called, ...group.own, ...(group.added ? [group.added] : [])] : []),
];
const all = (view: View) =>
  [
    ...mine(view),
    ...Object.values(view.discards).flat(),
    ...view.dead.stacks.flatMap(({ top, under }) => (top ? [top, under] : [under])),
    ...(view.dead.joined ? [view.dead.joined] : []),
    view.dead.rest.top,
    ...(view.dead.rest.under ? [view.dead.rest.under] : []),
  ].sort((a, b) => a.id - b.id);

test('what each Kan takes and does to the hand', () => {
  expect(kanSources('closed')).toEqual([]);
  expect(kanSources('open')).toHaveLength(3);
  expect(kanSources('added')).toHaveLength(3);
  expect(KANS.map(kanHand)).toEqual(['stays closed', 'opens', 'was open']);
});

test.each(EXAMPLES)('%s from %s: the same tiles throughout, and no more than there are', (kan, from) => {
  const first = all(kanTable(kan, from, 'ready'));
  for (const step of KAN_STEPS[kan]) expect(all(kanTable(kan, from, step))).toEqual(first);
  expect(new Set(first.map(({ id }) => id)).size).toBe(first.length);
  for (const { kind } of first) {
    expect(first.filter((tile) => tile.kind === kind).length).toBeLessThanOrEqual(COPIES_PER_KIND);
  }
});

test.each(EXAMPLES)('%s from %s: the four lie together, then a tile from the dead wall and a discard', (kan, from) => {
  const at = (step: (typeof KAN_STEPS)[KanKind][number]) => kanTable(kan, from, step);
  // Before it, a tile is drawn, or thrown by the player it is taken from.
  expect(mine(at('ready'))).toHaveLength(riichi.handSize + Number(kan !== 'open'));
  expect(at('ready').newest).toEqual(kan === 'open' ? at('ready').discards[from].at(-1) : undefined);

  const made = at('made');
  const four = made.closedKan ?? [made.group!.called, ...made.group!.own, ...(made.group!.added ? [made.group!.added] : [])];
  expect(four).toHaveLength(COPIES_PER_KIND);
  expect(new Set(four.map(({ kind }) => kind)).size).toBe(1);
  expect(made.group?.from).toBe(kan === 'closed' ? undefined : from);
  expect(made.drawn).toBeUndefined();

  // The top tile of the first stack comes, and the last tile of the wall joins the dead wall.
  const replaced = at('replacement');
  expect(replaced.drawn).toEqual(at('ready').dead.stacks[0]!.top);
  expect(replaced.dead.stacks[0]!.top).toBeUndefined();
  expect(replaced.dead.joined).toEqual(at('ready').dead.rest.under);
  for (const step of KAN_STEPS[kan]) {
    expect(at(step).dead.stacks).toHaveLength(DEAD_WALL_STACKS);
    expect(deadWallCount(at(step).dead)).toBe(DEAD_WALL_STACKS * STACK_TILES);
  }

  // The hand left is ready.
  const done = at('discarded');
  expect(done.discards.you.at(-1)).toEqual(done.newest);
  expect(usefulKinds({ concealed: [...done.hand, ...four.slice(1)].map(({ kind }) => kind) }, riichi)).toEqual(
    parseTiles('14s'),
  );
});

test.each(EXAMPLES)('%s from %s: when the new dora indicator is face up', (kan, from) => {
  const shown = KAN_STEPS[kan].map((step) => [step, kanTable(kan, from, step).dead.indicators.length]);
  expect(shown).toEqual(
    kan === 'closed'
      ? [['ready', 1], ['made', 1], ['indicator', 2], ['replacement', 2], ['discarded', 2]]
      : [['ready', 1], ['made', 1], ['replacement', 1], ['discarded', 1], ['indicator', 2]],
  );
  const { stacks, indicators } = kanTable(kan, from, 'indicator').dead;
  expect(indicators).toEqual([stacks[2]!.top, stacks[3]!.top]);
});
