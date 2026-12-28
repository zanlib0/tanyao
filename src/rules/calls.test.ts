import { expect, test } from 'vitest';
import { afterCall, CALL_HAND_EXAMPLE, CALL_STEPS, callSources, callTable, type TableView } from './calls';
import { usefulKinds } from './distance';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import type { Opponent } from './tablePlay';
import { COPIES_PER_KIND } from './tiles';

const junior = getLevel('junior');
const EXAMPLES = (['pon', 'chii'] as const).flatMap((call) =>
  callSources(call).map((from) => [call, from] as const),
);

test('Pon takes anyone’s discard, Chii only that of the player on the left', () => {
  expect([...callSources('pon')].sort()).toEqual(['across', 'left', 'right']);
  expect(callSources('chii')).toEqual(['left']);
});

test.each<[Opponent, string[]]>([
  ['left', []],
  ['across', ['left']],
  ['right', ['across', 'left']],
])('after a call from %s, play goes on from the right and %j miss a turn', (from, misses) => {
  expect(afterCall(from)).toEqual({ next: 'right', misses });
});

const all = ({ hand, group, discards }: TableView) => [
  ...hand,
  ...(group ? [group.called, ...group.own] : []),
  ...Object.values(discards).flat(),
];

test.each(EXAMPLES)('%s from %s: the tile goes to the group, then a discard without a draw', (call, from) => {
  const [thrown, taken, discarded, passed] = CALL_STEPS.map((step) => callTable(call, from, step)) as [
    TableView,
    TableView,
    TableView,
    TableView,
  ];
  expect(thrown.hand).toHaveLength(junior.handSize);
  expect(thrown.discards[from].at(-1)).toBe(thrown.newest);
  expect(thrown.group).toBeUndefined();

  expect(taken.group).toMatchObject({ called: thrown.newest, from });
  expect(taken.discards[from]).toEqual(thrown.discards[from].slice(0, -1));
  expect(taken.hand).toHaveLength(junior.handSize - 2);

  expect(discarded.hand).toHaveLength(junior.handSize - 3);
  expect(discarded.discards.you.at(-1)).toEqual(discarded.newest);
  expect(discarded.newest!.kind).toBe(CALL_HAND_EXAMPLE.discard);
  expect(discarded).toMatchObject({ misses: [] });
  expect(discarded.next).toBeUndefined();

  expect(passed).toEqual({ ...discarded, ...afterCall(from) });

  // The same tiles throughout, all of them Junior's, and no more than there are.
  const tiles = (view: TableView) => all(view).sort((a, b) => a.id - b.id);
  for (const view of [taken, discarded, passed]) expect(tiles(view)).toEqual(tiles(thrown));
  for (const { kind } of tiles(thrown)) {
    expect(junior.kinds).toContain(kind);
    expect(tiles(thrown).filter((tile) => tile.kind === kind).length).toBeLessThanOrEqual(COPIES_PER_KIND);
  }
});

test('either call leaves the hand shown ready', () => {
  for (const [call, waits] of [
    ['pon', '14s'],
    ['chii', '2m5p'],
  ] as const) {
    const { hand, group } = callTable(call, 'left', 'passed');
    const concealed = [...hand, group!.called, ...group!.own].map(({ kind }) => kind);
    expect(usefulKinds({ concealed }, junior)).toEqual(parseTiles(waits));
  }
});
