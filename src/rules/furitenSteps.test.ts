import { describe, expect, test } from 'vitest';
import { winningTiles } from './analysis';
import { TURN_ORDER, type Place } from './calls';
import { askFuriten, FURITEN_HAND_EXAMPLE, FURITEN_STEPS, furitenTable } from './furitenSteps';
import { discardedWait } from './furiten';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { scoreHand } from './scoring';
import { ALL_KINDS, COPIES_PER_KIND, type TileKind } from './tiles';

const level = getLevel('family');
const HAND = [...new Set(parseTiles(FURITEN_HAND_EXAMPLE))];
const STEPS = Array.from({ length: FURITEN_STEPS }, (_, step) => step);
const kindsOf = (step: number, place: Place) => furitenTable(step).discards[place].map(({ kind }) => kind);

/** What Across has passed up and could not take back by each step, written out by hand. */
const PASSED: readonly (readonly TileKind[])[] = [[], ['5p'], [], ['5p', '1m']];
/** Across's own discards since their hand last changed: waiting on one, they would have won. */
const WOULD_HAVE_WON: readonly (readonly TileKind[])[] = [['1m'], ['1m'], ['8s'], ['7s', '6z']];

/** Everything safe, and how it was let go. */
const SAFE: readonly Partial<Record<TileKind, string>>[] = [
  { '9p': 'discarded' },
  { '9p': 'discarded', '5p': 'passed' },
  { '9p': 'discarded' },
  { '9p': 'discarded', '5p': 'passed-after-riichi' },
];

test('the hand asked about is a Family hand and does not change', () => {
  expect(parseTiles(FURITEN_HAND_EXAMPLE)).toHaveLength(level.handSize);
  for (const step of STEPS) {
    expect(furitenTable(step).hand.map(({ kind }) => kind)).toEqual(parseTiles(FURITEN_HAND_EXAMPLE));
    expect(new Set(Object.values(furitenTable(step).discards).flat().map(({ id }) => id)).size).toBe(
      Object.values(furitenTable(step).discards).flat().length,
    );
  }
});

test('everyone discards in turn, and discards stay where they are', () => {
  let order: number[] = [];
  for (const step of STEPS) {
    const { discards } = furitenTable(step);
    // By id, which is the order they were played in.
    const all = TURN_ORDER.flatMap((by) => discards[by].map(({ id }) => ({ id, by }))).sort((a, b) => a.id - b.id);
    expect(all.map(({ by }) => by)).toEqual(all.map((_, at) => TURN_ORDER[at % TURN_ORDER.length]));
    expect(all.slice(0, order.length).map(({ id }) => id)).toEqual(order);
    order = all.map(({ id }) => id);
  }
});

test('the four steps: a discard, a tile let go, a draw, and one let go after Riichi', () => {
  expect(STEPS.map((step) => kindsOf(step, 'across').join(' '))).toEqual([
    '9p 1m',
    '9p 1m',
    '9p 1m 8s',
    '9p 1m 8s 7s 6z',
  ]);
  expect(STEPS.map((step) => kindsOf(step, 'left').at(-1))).toEqual(['9s', '5p', '5p', '5p']);
  expect(STEPS.map((step) => furitenTable(step).riichi?.kind)).toEqual([undefined, undefined, undefined, '7s']);
});

test('a discard to come in the next step is there once it has come', () => {
  for (const step of STEPS.slice(0, -1)) {
    const next = furitenTable(step + 1).discards.across;
    const { coming, discards } = furitenTable(step);
    expect([...discards.across, ...coming]).toEqual(next);
  }
  expect(furitenTable(FURITEN_STEPS - 1).coming).toEqual([]);
});

describe.each(STEPS)('at step %i', (step) => {
  test.each(HAND)('%s: a possible hand that waits on it, and the right answer', (kind) => {
    const { groups, waits, yaku, furiten } = askFuriten(step, kind);
    const concealed = groups.flat();
    const table = furitenTable(step);

    expect(concealed).toHaveLength(level.handSize);
    const visible = [...concealed, ...[...table.hand, ...Object.values(table.discards).flat()].map((tile) => tile.kind)];
    for (const one of ALL_KINDS) {
      expect(visible.filter((other) => other === one).length, one).toBeLessThanOrEqual(COPIES_PER_KIND);
    }
    expect(waits).toEqual(winningTiles({ concealed }, level));
    expect(waits).toContain(kind);
    expect(waits.filter((wait) => WOULD_HAVE_WON[step]!.includes(wait))).toEqual([]);

    const context = { selfDrawn: false, riichi: step === 3 };
    const score = scoreHand({ concealed: [...concealed, kind] }, kind, context, level)!;
    expect(score.yaku.map(({ id }) => id)).toEqual(yaku);
    expect(yaku.length).toBeGreaterThan(0);

    const barred = discardedWait(waits, [...kindsOf(step, 'across'), ...PASSED[step]!]);
    expect(furiten?.how).toBe(SAFE[step]![kind]);
    expect(furiten !== undefined).toBe(barred !== undefined);
    if (furiten) expect(furiten.tile.kind).toBe(kind);
  });
});

test('the 9 is safe even against a 78, and a 6 is not: another shape waits on it', () => {
  for (const step of STEPS) {
    expect(askFuriten(step, '9p').groups.at(-1)).toEqual(['7p', '8p']);
    expect(askFuriten(step, '6p').groups.at(-1)).not.toEqual(['7p', '8p']);
  }
});

test('the 5 let go is the one the left player discarded, the second time after Riichi', () => {
  const left = (step: number) => furitenTable(step).discards.left;
  expect(askFuriten(1, '5p').furiten).toMatchObject({ from: 'left', tile: left(1)[1] });
  expect(askFuriten(3, '5p').furiten).toMatchObject({ from: 'left', tile: left(3)[3] });
});

test('the part that waits comes last, and waits on the same without the groups before it', () => {
  for (const step of STEPS) {
    for (const kind of HAND) {
      const { groups, waits } = askFuriten(step, kind);
      const shape = groups.at(-1)!;
      // Two tiles for a sequence need a pair beside them, as two pairs or a single tile do not.
      const alone = shape.length === 2 ? [...shape, '5z' as const, '5z' as const] : shape;
      const melds = (alone.length - 1) / 3;
      expect(winningTiles({ concealed: alone }, { ...level, melds, sevenPairs: false }), kind).toEqual(waits);
    }
  }
});
