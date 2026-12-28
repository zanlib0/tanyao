/** Follows the chart of issue #82 as a player would, and compares its totals with the rules. */
import { expect, test } from 'vitest';
import { CHART_EXAMPLE, FU_CHART, FU_STOPS, stepsFor } from './fuChart';
import { countFuHand, dealFuHands, layFuHand, type FuHand, type FuHandCount } from './fuHands';
import { parseTiles } from './notation';
import { createRandom } from './random';
import type { TileKind, Wind } from './tiles';

const SEAT_TILES: Record<Wind, string> = { east: '1z', south: '2z', west: '3z', north: '4z' };

/**
 * From the groups on the table, how the hand was won, and the amounts printed on the chart.
 * Notes each part of the chart it goes through.
 */
function followChart(hand: FuHand, groups: FuHandCount['groups'], note: (part: string) => void = () => {}) {
  if (groups.length === 7) {
    note('Seven Pairs');
    return { fingers: null, fu: FU_CHART.sevenPairs };
  }

  let fingers = 0;
  for (const group of groups) {
    const kinds: string[] = group.map(({ kind }) => kind);
    const [kind] = kinds as [string];
    const outside = /^[19]|z$/.test(kind) ? 1 : 0;
    const completed = group.some(({ id }) => id === hand.winning.id);
    if (group.length === 4) {
      note(`Kan ${outside}`);
      fingers += FU_CHART.triplets.kan[outside]!;
    } else if (group.length === 2) {
      if (/[567]z/.test(kind)) {
        note('dragon pair');
        fingers += FU_CHART.pair.one;
      }
      const winds = [kind === '1z', kind === SEAT_TILES[hand.seat]].filter(Boolean).length;
      if (winds > 0) {
        note(winds === 2 ? 'pair of both winds' : 'pair of one wind');
        fingers += winds === 2 ? FU_CHART.pair.both : FU_CHART.pair.one;
      }
      if (completed) {
        note('wait on the pair');
        fingers += FU_CHART.wait;
      }
    } else if (kinds[1] === kind) {
      const row = completed && hand.won === 'ron' ? 'byRon' : 'concealed';
      note(`${row} ${outside}`);
      fingers += FU_CHART.triplets[row][outside]!;
    } else if (completed) {
      const ranks = kinds.map((tile) => Number(tile[0])).sort();
      const at = ranks.indexOf(Number(hand.winning.kind[0]));
      const edge = (at === 2 && ranks[2] === 3) || (at === 0 && ranks[0] === 7);
      if (at === 1 || edge) {
        note(edge ? 'wait on the edge' : 'wait on the middle');
        fingers += FU_CHART.wait;
      }
    }
  }

  const ron = hand.won === 'ron';
  note(`${fingers === 0 ? 'Pinfu' : 'fingers up'}, ${hand.won}`);
  if (fingers === 0) return { fingers, fu: ron ? FU_CHART.pinfu.ron : FU_CHART.pinfu.selfDraw };
  if (ron) return { fingers, fu: FU_CHART.from.ron + FU_CHART.step * stepsFor(fingers) };
  fingers += FU_CHART.selfDraw;
  return { fingers, fu: FU_CHART.from.selfDraw + FU_CHART.step * stepsFor(fingers) };
}

test('the chart gives the amounts of issue #82', () => {
  expect(FU_CHART).toEqual({
    sevenPairs: 25,
    pinfu: { selfDraw: 20, ron: 30 },
    from: { selfDraw: 20, ron: 30 },
    step: 10,
    triplets: { byRon: [1, 2], concealed: [2, 4], kan: [8, 16] },
    pair: { one: 1, both: 2 },
    wait: 1,
    selfDraw: 1,
  });
  expect(CHART_EXAMPLE).toMatchObject({ fingers: 7, total: 40 });
  expect(CHART_EXAMPLE.parts.map(({ fingers }) => fingers)).toEqual([4, 0, 0, 1, 1]);
  expect([0, 1, 5, 6, 10, 11].map(stepsFor)).toEqual([0, 1, 1, 2, 2, 3]);
});

/** Every part of the chart. For triplets and Kans, 0 is 2 to 8 and 1 is 1, 9 or an honour. */
const PARTS = [
  'Seven Pairs',
  'byRon 0',
  'byRon 1',
  'concealed 0',
  'concealed 1',
  'Kan 0',
  'Kan 1',
  'dragon pair',
  'pair of one wind',
  'pair of both winds',
  'wait on the middle',
  'wait on the edge',
  'wait on the pair',
  'Pinfu, self-draw',
  'Pinfu, ron',
  'fingers up, self-draw',
  'fingers up, ron',
];

test('following the chart gives the total of the rules for every hand of many rounds', () => {
  const random = createRandom(82);
  const met = new Map(PARTS.map((part) => [part, 0]));
  // Nearly all the time goes on dealing: a round takes hundreds of tries.
  for (let round = 0; round < 60; round++) {
    for (const hand of dealFuHands(random)) {
      const counted = countFuHand(hand)!;
      const { fingers, fu } = followChart(hand, counted.groups, (part) => met.set(part, met.get(part)! + 1));
      if (fu !== counted.total) expect.fail(`${fu} by the chart, ${counted.total} by the rules: ${JSON.stringify(hand)}`);
      // No fingers up is Pinfu, and nothing else is.
      expect(fingers === 0).toBe(counted.score.yaku.some(({ id }) => id === 'pinfu'));
    }
  }
  // Fewer rounds must not lose a part of the chart.
  expect([...met].filter(([, times]) => !(times >= 5))).toEqual([]);
  // Under half a second; the limit is for a slow machine.
}, 20_000);

test.each<[string, string, TileKind, FuHand['won'], Wind, TileKind[], number, number]>([
  ['the example', '111678m46p234s77z', '5p', 'self-draw', 'south', [], 7, 40],
  ['Pinfu but for a pair of dragons, by self-draw', '234567m34p789s77z', '5p', 'self-draw', 'south', [], 2, 30],
  ['Pinfu but for a pair of dragons, by Ron', '234567m34p789s77z', '5p', 'ron', 'south', [], 1, 40],
  ['Pinfu but for a pair of both winds', '234567m34p789s11z', '5p', 'ron', 'east', [], 2, 40],
  ['Pinfu but for an edge wait', '234567m1222p789s', '3p', 'self-draw', 'south', [], 2, 30],
  ['a pair of another wind', '234567m34p789s33z', '5p', 'ron', 'south', [], 0, 30],
  ['a triplet completed by Ron', '234678m234s99p44z', '4z', 'ron', 'south', [], 2, 40],
  ['the same by self-draw', '234678m234s99p44z', '4z', 'self-draw', 'south', [], 5, 30],
  ['five fingers, by Ron', '999m234567s45p66z', '6p', 'ron', 'south', [], 5, 40],
  ['six fingers, by Ron', '999m234567s46p66z', '5p', 'ron', 'south', [], 6, 50],
  ['two Kans', '234m46p77z', '5p', 'self-draw', 'south', ['9m', '5s'], 27, 80],
])('%s', (_, concealed, winning, won, seat, kans, fingers, fu) => {
  const hand = layFuHand(parseTiles(concealed), winning, kans, won, seat);
  const counted = countFuHand(hand)!;
  expect(followChart(hand, counted.groups)).toEqual({ fingers, fu });
  expect(counted.total).toBe(fu);
});

test('the shortcuts below the chart hold', () => {
  expect(FU_STOPS).toEqual({ limitHan: 5, fu: 40 });
  // Five fingers, the self-draw among them, still make one step.
  expect(FU_CHART.from.selfDraw + FU_CHART.step * stepsFor(5)).toBe(30);
  expect(FU_CHART.from.ron + FU_CHART.step * stepsFor(5)).toBe(40);
});
