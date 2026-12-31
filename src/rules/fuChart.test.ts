/** Follows the raw-fu WWPT guide as a player would, and compares its totals with the rules. */
import { expect, test } from 'vitest';
import { calledTiles, winReadings, type Call, type HandKinds } from './analysis';
import { countFu, meldLine } from './fu';
import {
  CHART_EXAMPLE,
  DEFAULT_TRIPLET_BUILDER,
  FU_CHART,
  tripletFu,
  tripletFuBuilder,
} from './fuChart';
import { countFuHand, dealFuHands, layFuHand, type FuHand } from './fuHands';
import { getLevel } from './levels';
import { parseTiles } from './notation';
import { createRandom, shuffle, type Random } from './random';
import { groupTiles } from './round';
import { scoreHand, YAKU_RULES, type WinContext } from './scoring';
import { ALL_KINDS, isTerminalOrHonour, rankOf, SUITED_KINDS, type Tile, type TileKind, type Wind } from './tiles';

const SEAT_TILES: Record<Wind, string> = { east: '1z', south: '2z', west: '3z', north: '4z' };

/**
 * From the groups on the table, how the hand was won, and the raw-fu amounts on `/fu`.
 * `open` says which groups were called. Notes each part of the guide it goes through.
 */
function followChart(
  hand: Pick<FuHand, 'won' | 'seat' | 'winning'>,
  groups: readonly (readonly Tile[])[],
  note: (part: string) => void = () => {},
  open: readonly boolean[] = [],
) {
  if (groups.length === 7) {
    note('Seven Pairs');
    return { raw: FU_CHART.sevenPairs, fu: FU_CHART.sevenPairs };
  }

  const openHand = open.includes(true);
  const ron = hand.won === 'ron';
  let extra = 0;

  for (const [index, group] of groups.entries()) {
    const called = open[index] === true;
    const kinds: string[] = group.map(({ kind }) => kind);
    const [kind] = kinds as [string];
    const outside = /^[19]|z$/.test(kind);
    const tripletOrKan = (concealed: boolean, kan: boolean) => {
      note(`${concealed ? '' : 'open '}${kan ? 'Kan' : 'triplet'} ${outside ? 1 : 0}`);
      extra += tripletFu({ concealed, outside, kan });
    };
    const completed = group.some(({ id }) => id === hand.winning.id);
    if (group.length === 4) {
      tripletOrKan(!called, true);
    } else if (group.length === 2) {
      if (/[567]z/.test(kind)) {
        note('dragon pair');
        extra += FU_CHART.pair.one;
      }
      const winds = [kind === '1z', kind === SEAT_TILES[hand.seat]].filter(Boolean).length;
      if (winds > 0) {
        note(winds === 2 ? 'pair of both winds' : 'pair of one wind');
        extra += winds === 2 ? FU_CHART.pair.both : FU_CHART.pair.one;
      }
      if (completed) {
        note('wait on the pair');
        extra += FU_CHART.wait.oneKind;
      }
    } else if (kinds[1] === kind) {
      tripletOrKan(!called && !(completed && ron), false);
    } else if (completed) {
      const ranks = kinds.map((tile) => Number(tile[0])).sort();
      const at = ranks.indexOf(Number(hand.winning.kind[0]));
      const edge = (at === 2 && ranks[2] === 3) || (at === 0 && ranks[0] === 7);
      if (at === 1 || edge) {
        note(edge ? 'wait on the edge' : 'wait on the middle');
        extra += FU_CHART.wait.oneKind;
      }
    }
  }

  const pinfu = extra === 0 && !openHand;
  const bare = openHand ? 'open, nothing' : 'Pinfu';
  note(`${extra === 0 ? bare : `${openHand ? 'open' : 'closed'}, extra fu`}, ${hand.won}`);

  const winFu = ron
    ? openHand
      ? FU_CHART.win.openRon
      : FU_CHART.win.closedRon
    : pinfu
      ? 0
      : FU_CHART.win.tsumo;

  const raw = FU_CHART.base + winFu + extra;
  const rounded = Math.ceil(raw / FU_CHART.step) * FU_CHART.step;
  const fu = pinfu && !ron ? rounded : Math.max(FU_CHART.floor, rounded);
  return { raw, fu };
}

test('the guide gives the raw-fu amounts of the rules', () => {
  expect(FU_CHART).toMatchObject({
    sevenPairs: 25,
    base: 20,
    step: 10,
    floor: 30,
    win: { closedRon: 10, tsumo: 2, openRon: 0, pinfuTsumo: 20, pinfuRon: 30 },
    wait: { oneKind: 2, multiKind: 0 },
    pair: { one: 2, both: 4, other: 0 },
    triplet: { start: 2, concealed: 2, outside: 2, kan: 4 },
  });
  expect(FU_CHART.waitExamples.oneKind.map(({ name, fu }) => [name, fu])).toEqual([
    ['Gap', 2],
    ['Edge', 2],
    ['Pair', 2],
  ]);
  expect(FU_CHART.waitExamples.multiKind.map(({ name, fu }) => [name, fu])).toEqual([
    ['Two-sided', 0],
    ['Two-pair', 0],
  ]);
  expect(FU_CHART.pairExamples.map(({ name, fu }) => [name, fu])).toEqual([
    ['Dragon', 2],
    ['Seat or prevalent wind', 2],
    ['Both seat and prevalent wind', 4],
    ['Any other pair', 0],
  ]);
  expect(CHART_EXAMPLE).toMatchObject({
    base: 20,
    fu: { win: 2, wait: 2, pair: 0, triplets: 8 },
    triplet: [2, 4, 8],
    sum: 32,
    total: 40,
  });
});

test('the triplet/Kan builder covers all 8 combinations from the rules', () => {
  expect(tripletFuBuilder(DEFAULT_TRIPLET_BUILDER)).toMatchObject({
    fu: 2,
    reason: 'Open triplet of 5s',
    equation: '2 fu',
    piece: { type: 'triplet', open: true, tiles: ['5p', '5p', '5p'] },
  });

  const cases: [boolean, boolean, boolean, number, string, string][] = [
    [false, false, false, 2, '2 fu', 'Open triplet of 5s'],
    [true, false, false, 4, '2 × 2 = 4 fu', 'Concealed triplet of 5s'],
    [false, true, false, 4, '2 × 2 = 4 fu', 'Open triplet of 9s'],
    [true, true, false, 8, '2 × 2 × 2 = 8 fu', 'Concealed triplet of 9s'],
    [false, false, true, 8, '2 × 4 = 8 fu', 'Open Kan of 5s'],
    [true, false, true, 16, '2 × 2 × 4 = 16 fu', 'Closed Kan of 5s'],
    [false, true, true, 16, '2 × 2 × 4 = 16 fu', 'Open Kan of 9s'],
    [true, true, true, 32, '2 × 2 × 2 × 4 = 32 fu', 'Closed Kan of 9s'],
  ];

  for (const [closed, outside, kan, fu, equation, reason] of cases) {
    const built = tripletFuBuilder({ closed, outside, kan });
    expect(built).toMatchObject({ fu, equation, reason });
    expect(built.piece.tiles).toHaveLength(kan ? 4 : 3);
    expect(Boolean(built.piece.open)).toBe(!closed);
    expect(built.steps.at(-1)!.value).toBe(fu);
    expect(tripletFu({ concealed: closed, outside, kan })).toBe(fu);
  }
});

test('the rule for triplets and Kans gives the amounts of the rules for every kind', () => {
  for (const kind of ALL_KINDS) {
    const outside = isTerminalOrHonour(kind);
    for (const type of ['triplet', 'kan'] as const) {
      const tiles = Array<TileKind>(type === 'kan' ? 4 : 3).fill(kind);
      // Drawn or held, called, and for a triplet finished by Ron.
      const ways = [
        { open: false, ron: false },
        { open: true, ron: false },
        ...(type === 'triplet' ? [{ open: false, ron: true }] : []),
      ];
      for (const { open, ron } of ways) {
        const fu = tripletFu({ concealed: !open && !ron, outside, kan: type === 'kan' });
        expect(fu, `${type} of ${kind}, open ${open}, Ron ${ron}`).toBe(
          meldLine({ type, tiles, ...(open && { open }) }, !ron)!.fu,
        );
      }
    }
  }
});

/** Every part of the guide. For triplets and Kans, 0 is 2 to 8 and 1 is 1, 9 or an honour. */
const PARTS = [
  'Seven Pairs',
  'open triplet 0',
  'open triplet 1',
  'triplet 0',
  'triplet 1',
  'open Kan 0',
  'open Kan 1',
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
  'open, nothing, self-draw',
  'open, nothing, ron',
  'closed, extra fu, self-draw',
  'closed, extra fu, ron',
  'open, extra fu, self-draw',
  'open, extra fu, ron',
];

const tally = () => new Map<string, number>();
const add = (met: Map<string, number>) => (part: string) => void met.set(part, (met.get(part) ?? 0) + 1);
const rarely = (met: Map<string, number>, parts: readonly string[]) =>
  parts.filter((part) => !((met.get(part) ?? 0) >= 5));

test('following the guide gives the total of the rules for every hand of the drill', () => {
  const random = createRandom(82);
  const met = tally();
  // Nearly all the time goes on dealing: a round takes hundreds of tries.
  for (let round = 0; round < 30; round++) {
    for (const hand of dealFuHands(random)) {
      const counted = countFuHand(hand)!;
      const { reading } = counted.score;
      const open = reading.shape === 'standard' ? reading.melds.map((meld) => meld.open === true) : [];
      const { raw, fu } = followChart(hand, counted.groups, add(met), open);
      if (fu !== counted.total) expect.fail(`${fu} by the guide, ${counted.total} by the rules: ${JSON.stringify(hand)}`);
      // Closed, no extra fu beyond base + win is Pinfu, and nothing else is.
      const chartPinfu =
        hand.calls.length === 0 &&
        reading.shape === 'standard' &&
        raw === (hand.won === 'ron' ? FU_CHART.win.pinfuRon : FU_CHART.win.pinfuTsumo);
      const rulesPinfu = counted.score.yaku.some(({ id }) => id === 'pinfu');
      if (chartPinfu !== rulesPinfu) expect(chartPinfu).toBe(rulesPinfu);
    }
  }
  // Fewer rounds must not lose a part of the guide.
  expect(rarely(met, PARTS)).toEqual([]);
});

const RIICHI = getLevel('riichi');
const SEATS = Object.keys(SEAT_TILES) as Wind[];
const LOW_SUITED = SUITED_KINDS.filter((kind) => rankOf(kind) <= 7);

/** Any winning hand of four groups and a pair, or seven pairs, called or not. */
function dealHand(random: Random) {
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const seat = pick(SEATS);
  const won: FuHand['won'] = pick(['self-draw', 'ron']);
  for (;;) {
    const concealed: TileKind[] = [];
    const kans: TileKind[] = [];
    const calls: Call[] = [];
    if (random() < 0.05) {
      concealed.push(...shuffle(ALL_KINDS, random).slice(0, 7).flatMap((kind) => [kind, kind]));
    } else {
      // Some hands are closed, and some are nothing but sequences.
      const callShare = pick([0, 0.3, 0.7]);
      const plain = random() < 0.25;
      for (let group = 0; group < 4; group++) {
        const call = random() < callShare;
        const roll = plain ? 0 : random();
        if (roll < 0.45) {
          const tile = pick(LOW_SUITED);
          const at = ALL_KINDS.indexOf(tile);
          if (call) calls.push({ type: 'chii', tile });
          else concealed.push(...ALL_KINDS.slice(at, at + 3));
        } else {
          const tile = pick(ALL_KINDS);
          if (roll < 0.8) {
            if (call) calls.push({ type: 'pon', tile });
            else concealed.push(tile, tile, tile);
          } else if (call) calls.push({ type: pick(['kan', 'added-kan']), tile });
          else kans.push(tile);
        }
      }
      const valued: TileKind[] = ['5z', '6z', '7z', '1z', SEAT_TILES[seat] as TileKind];
      const pair = pick(!plain && random() < 0.4 ? valued : ALL_KINDS);
      concealed.push(pair, pair);
    }
    const all = [...concealed, ...calledTiles(calls), ...kans.flatMap((kind) => [kind, kind, kind, kind])];
    const counts = new Map<TileKind, number>();
    let tooMany = false;
    for (const kind of all) {
      const next = (counts.get(kind) ?? 0) + 1;
      if (next > 4) {
        tooMany = true;
        break;
      }
      counts.set(kind, next);
    }
    if (tooMany) continue;
    const hand: HandKinds = { concealed, kans, calls };
    return { hand, all, seat, won, winning: pick(concealed) };
  }
}

test('following the guide gives the total of the rules for every reading of many open and closed hands', () => {
  const random = createRandom(94);
  const met = tally();
  for (let dealt = 0; dealt < 3_000; dealt++) {
    const { hand, all, seat, won, winning } = dealHand(random);
    for (const call of hand.calls!) add(met)(`called ${call.type}`);
    const context = { selfDrawn: won === 'self-draw', riichi: false, seat };
    const tiles = all.map((kind, id) => ({ id, kind }));
    const winningTile = tiles.find(({ kind }) => kind === winning)!;
    const readings = winReadings(hand, winning, RIICHI);
    if (readings.length === 0) expect(readings.length).toBeGreaterThan(0);
    for (const win of readings) {
      const input = { win, tiles: all, winningTile: winning, context };
      const pinfu = Boolean(YAKU_RULES.pinfu!.check(input));
      const { sum, total, lines } = countFu(win, winning, context, pinfu);
      const lineSum = lines.reduce((fu, line) => fu + line.fu, 0);
      if (lineSum !== sum) expect(lineSum).toBe(sum);
      const { groups } = groupTiles(win, tiles, winningTile);
      const open = win.shape === 'standard' ? win.melds.map((meld) => meld.open === true) : [];
      const chart = followChart({ won, seat, winning: winningTile }, groups, add(met), open);
      if (chart.fu !== total) {
        expect.fail(`${chart.fu} by the guide, ${total} by the rules: ${JSON.stringify({ hand, winning, won, seat })}`);
      }
    }
  }
  const calls = ['chii', 'pon', 'kan', 'added-kan'].map((type) => `called ${type}`);
  expect(rarely(met, [...PARTS, ...calls])).toEqual([]);
});

test.each<[string, string, TileKind, FuHand['won'], Wind, TileKind[], number, number]>([
  ['the example', '234m678p345s555z5p', '5p', 'self-draw', 'south', [], 32, 40],
  ['Pinfu by tsumo', '234567m34p789s22p', '5p', 'self-draw', 'south', [], 20, 20],
  ['a two-pair wait by tsumo', '234678m234s99p44s', '4s', 'self-draw', 'south', [], 26, 30],
  ['Pinfu but for a pair of dragons, by tsumo', '234567m34p789s77z', '5p', 'self-draw', 'south', [], 24, 30],
  ['Pinfu but for a pair of dragons, by Ron', '234567m34p789s77z', '5p', 'ron', 'south', [], 32, 40],
  ['Pinfu but for a pair of both winds', '234567m34p789s11z', '5p', 'ron', 'east', [], 34, 40],
  ['Pinfu but for an edge wait', '234567m1222p789s', '3p', 'self-draw', 'south', [], 24, 30],
  ['a pair of another wind', '234567m34p789s33z', '5p', 'ron', 'south', [], 30, 30],
  ['a triplet completed by Ron', '234678m234s99p44z', '4z', 'ron', 'south', [], 34, 40],
  ['the same by tsumo', '234678m234s99p44z', '4z', 'self-draw', 'south', [], 30, 30],
  ['exact 40 by Ron', '999m234567s45p66z', '6p', 'ron', 'south', [], 40, 40],
  ['42 rounded to 50 by Ron', '999m234567s46p66z', '5p', 'ron', 'south', [], 42, 50],
  ['two Kans', '234m46p77z', '5p', 'self-draw', 'south', ['9m', '5s'], 74, 80],
])('%s', (_, concealed, winning, won, seat, kans, raw, fu) => {
  const hand = layFuHand(parseTiles(concealed), winning, kans, won, seat);
  const counted = countFuHand(hand)!;
  expect(followChart(hand, counted.groups)).toEqual({ raw, fu });
  expect(counted.total).toBe(fu);
});

/** Every reading of an open hand. `concealed` is without the winning tile. */
function openCounts(
  concealed: string,
  winning: TileKind,
  won: FuHand['won'],
  seat: Wind,
  calls: Call[],
  kans: TileKind[] = [],
) {
  const hand = { concealed: [...parseTiles(concealed), winning], calls, kans };
  const context = { selfDrawn: won === 'self-draw', riichi: false, seat };
  return winReadings(hand, winning, RIICHI).map((win) => {
    const all = [...hand.concealed, ...calledTiles(calls), ...kans.flatMap((kind) => [kind, kind, kind, kind])];
    const tiles = all.map((kind, id) => ({ id, kind }));
    const winningTile = tiles.find(({ kind }) => kind === winning)!;
    const counted = countFu(win, winning, context, false);
    const { groups } = groupTiles(win, tiles, winningTile);
    const open = win.shape === 'standard' ? win.melds.map((meld) => meld.open === true) : [];
    return {
      chart: followChart({ won, seat, winning: winningTile }, groups, undefined, open),
      sum: counted.sum,
      total: counted.total,
    };
  });
}

const chii = (tile: TileKind): Call => ({ type: 'chii', tile });
const pon = (tile: TileKind): Call => ({ type: 'pon', tile });

test.each<[string, string, TileKind, FuHand['won'], Call[], TileKind[], number, number, number]>([
  ['nothing, by Ron: 20 raised by the 30-fu floor', '234567m34p22p', '5p', 'ron', [chii('7s')], [], 20, 30, 30],
  ['nothing, by tsumo', '234567m34p22p', '5p', 'self-draw', [chii('7s')], [], 22, 22, 30],
  ['a pon of simples, by Ron', '234567m34p22p', '5p', 'ron', [pon('6s')], [], 22, 22, 30],
  ['a pon of 9s and a dragon pair', '234567m34p77z', '5p', 'ron', [pon('9s')], [], 26, 26, 30],
  // 20, tsumo 2, open 9s 4, concealed 1s 8, dragon pair 2, edge 2.
  ['a concealed triplet beside a pon', '111m12p77z456s', '3p', 'self-draw', [pon('9s')], [], 38, 38, 40],
  // 20, open Kan of 5s 8, added Kan of East 16, closed Kan of 2s 16, single wait 2.
  [
    'every kind of Kan, by Ron',
    '456m8p',
    '8p',
    'ron',
    [{ type: 'kan', tile: '5s' }, { type: 'added-kan', tile: '1z' }],
    ['2s'],
    62,
    62,
    70,
  ],
  // 20, pair of both winds 4, a triplet finished by Ron 4, open added Kan of 3s 8.
  ['both winds and a triplet by Ron', '234m99p11z', '9p', 'ron', [{ type: 'added-kan', tile: '3s' }, chii('4p')], [], 36, 36, 40],
  ['one pair left of four calls', '3z', '3z', 'ron', [chii('1m'), chii('4m'), chii('2p'), chii('5s')], [], 22, 22, 30],
])('open: %s', (_, concealed, winning, won, calls, kans, raw, sum, total) => {
  const counts = openCounts(concealed, winning, won, 'east', calls, kans);
  expect(counts.length).toBeGreaterThan(0);
  for (const count of counts) {
    expect(count).toMatchObject({ chart: { raw, fu: total }, sum, total });
  }
});

test('an open hand gives up what a closed one has', () => {
  const score = (concealed: string, winning: TileKind, calls: Call[], context: Partial<WinContext> = {}) =>
    scoreHand(
      { concealed: [...parseTiles(concealed), winning], calls },
      winning,
      { selfDrawn: true, riichi: false, seat: 'south', ...context },
      RIICHI,
    )!;
  const ids = (of: ReturnType<typeof score>) => of.yaku.map(({ id, han }) => [id, han]);
  // No Fully Concealed Hand and no Pinfu; the straight is worth one han less.
  const straight = score('456789m34p22s', '5p', [chii('1m')]);
  expect(ids(straight)).toEqual([['ittsu', 1]]);
  expect(straight.fu).toMatchObject({ total: 30 });
  // Three triplets, one of them called, are not three concealed triplets.
  const triplets = score('222m333p45s88s', '6s', [pon('4s')]);
  expect(ids(triplets)).toEqual([['tanyao', 1]]);
  // A Ron without a yaku is still no win.
  expect(score('234567m34p22p', '5p', [chii('7s')], { selfDrawn: false })).toMatchObject({ yaku: [], han: 0 });
  // By Ron an open hand with a yaku pays on 30 fu: 30 doubled three times, four times over.
  expect(score('234567m34p22p', '5p', [pon('7z')], { selfDrawn: false }).payment.total).toBe(1000);
});
