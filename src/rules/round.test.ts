import { describe, expect, test } from 'vitest';
import { getLevel, type LevelConfig } from './levels';
import { formatTiles } from './notation';
import { act, comingDraws, drawsLeft, kanOptions, newestOpponentDiscards, revealedIndicators, revealedUradora, startRound, type Action, type Refusal, type RoundState } from './round';
import type { Tile } from './tiles';
import { dealRound, fixedDeal, type FixedDeal } from './wall';

const baby = getLevel('baby');

const start = (fixed: FixedDeal, level: LevelConfig = baby) =>
  startRound(level, fixedDeal(level, fixed));

/** Applies an action that must be accepted. */
function play(state: RoundState, ...actions: Action[]): RoundState {
  return actions.reduce((current, action) => {
    const result = act(current, action);
    if (!result.ok) throw new Error(`${action.type} refused: ${result.refusal.message}`);
    return result.state;
  }, state);
}

function refusal(state: RoundState, action: Action): Refusal {
  const before = structuredClone(state);
  const result = act(state, action);
  if (result.ok) throw new Error(`${action.type} was accepted`);
  expect(state).toEqual(before);
  return result.refusal;
}

const draw: Action = { type: 'draw' };
const win: Action = { type: 'win' };
const riichi: Action = { type: 'riichi' };
const discard = (tile: Tile): Action => ({ type: 'discard', tileId: tile.id });
const tsumogiri = (state: RoundState) => play(state, discard(state.drawn!));
const kinds = (tiles: readonly Tile[]) => formatTiles(tiles.map((tile) => tile.kind));
const held = (state: RoundState, kind: string) => state.hand.find((tile) => tile.kind === kind)!;

/** No tile completes it, so discarding every draw never wins. */
const HOPELESS = '147m258p369s1p';

describe('drawing and discarding', () => {
  test('a round starts before the first draw with the hand sorted', () => {
    const state = start({ hand: '9s1m5p3m2p7s4p6m8s1s' });
    expect(state.phase).toBe('awaiting-draw');
    expect(kinds(state.hand)).toBe('136m245p1789s');
    expect(state.drawn).toBeNull();
    expect(drawsLeft(state)).toBe(17);
  });

  test('the drawn tile is kept apart, and a discard sorts the rest', () => {
    let state = play(start({ hand: HOPELESS, draws: '2m' }), draw);
    expect(state.phase).toBe('awaiting-discard');
    expect(state.drawn!.kind).toBe('2m');
    expect(kinds(state.hand)).toBe('147m1258p369s');
    expect(drawsLeft(state)).toBe(16);

    const gone = held(state, '7m');
    state = play(state, discard(gone));
    expect(state.phase).toBe('awaiting-draw');
    expect(state.drawn).toBeNull();
    expect(kinds(state.hand)).toBe('124m1258p369s');
    expect(state.discards).toEqual([{ tile: gone, turn: 1, riichi: false }]);
  });

  test('17 draws, then the hand ends as a draw', () => {
    let state = start({ hand: HOPELESS });
    for (let turn = 1; turn <= 17; turn++) {
      expect(state.phase).toBe('awaiting-draw');
      state = tsumogiri(play(state, draw));
    }
    expect(state.phase).toBe('drawn-out');
    expect(state.discards).toHaveLength(17);
    expect(drawsLeft(state)).toBe(0);
    expect(state.win).toBeNull();
    for (const action of [draw, win, riichi]) {
      expect(refusal(state, action).reason).toEqual({ code: 'round-over' });
    }
  });

  test('the draw limit comes from the level and seat', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 2 } };
    const state = tsumogiri(play(tsumogiri(play(start({ hand: HOPELESS }, level), draw)), draw));
    expect(state.phase).toBe('drawn-out');
  });

  test('actions out of turn are refused', () => {
    const state = start({ hand: HOPELESS });
    const first = state.hand[0]!;
    for (const action of [win, riichi, discard(first)]) {
      expect(refusal(state, action).reason).toEqual({ code: 'not-drawn' });
    }
    const drawn = play(state, draw);
    expect(refusal(drawn, draw).reason).toEqual({ code: 'already-drawn' });
    expect(refusal(drawn, { type: 'discard', tileId: -1 }).reason).toEqual({ code: 'tile-not-held' });
    expect(refusal(drawn, { type: 'cancel-riichi' }).reason).toEqual({ code: 'riichi-not-chosen' });
  });

  test('every physical tile stays in exactly one place', () => {
    const deal = dealRound(baby, 99);
    const everywhere = (state: RoundState) =>
      [...state.hand, ...(state.drawn ? [state.drawn] : []), ...state.live, ...state.discards.map((d) => d.tile)]
        .map((tile) => tile.id)
        .sort((a, b) => a - b);
    let state = startRound(baby, deal);
    const all = everywhere(state);
    for (let turn = 0; turn < 17; turn++) {
      state = play(state, draw);
      expect(everywhere(state)).toEqual(all);
      state = play(state, discard(state.hand[turn % 10]!));
      expect(everywhere(state)).toEqual(all);
    }
  });

  test('a deal for another level is rejected', () => {
    expect(() => startRound(getLevel('junior'), dealRound(baby, 1))).toThrow();
  });
});

describe('Win', () => {
  test('a complete hand wins and is scored, with its groups as tiles', () => {
    const state = play(start({ hand: '345p666s789s9p', draws: '9p' }), draw, win);
    expect(state.phase).toBe('won');
    const result = state.win!;
    expect(result.winningTile).toBe(state.drawn);
    expect(result.groups.map(kinds)).toEqual(['345p', '666s', '789s', '99p']);
    expect(result.winningGroup).toBe(3);
    expect(result.groups[3]).toContainEqual(state.drawn);
    expect(result.groups.flat().map((t) => t.id).sort()).toEqual(
      [...state.hand, state.drawn!].map((t) => t.id).sort(),
    );
    expect(result.score.payment).toEqual({ each: 300, total: 900 });
    expect(refusal(state, discard(state.hand[0]!)).reason).toEqual({ code: 'round-over' });
  });

  test('a wrong declaration says what is missing and changes nothing', () => {
    const state = play(start({ hand: '345p666s789s1p', draws: '9p' }), draw);
    const refused = refusal(state, win);
    expect(refused.reason).toEqual({ code: 'incomplete-hand', melds: 3, hasPair: false });
    expect(refused.message).toBe('Needs a pair.');
  });

  test('discarding from a complete hand is recorded as a missed win', () => {
    let state = play(start({ hand: '345p666s789s9p', draws: '1m9p' }), draw);
    state = tsumogiri(state);
    expect(state.missedWins).toEqual([]);
    state = play(state, draw);
    const { drawn } = state;
    const gone = held(state, '3p');
    state = play(state, discard(gone));
    expect(state.phase).toBe('awaiting-draw');
    expect(state.missedWins).toHaveLength(1);
    const [missed] = state.missedWins;
    expect(missed).toMatchObject({ turn: 2, winningTile: drawn, discarded: gone });
    expect(kinds(missed!.tiles)).toBe('34599p666789s');
  });
});

describe('Riichi', () => {
  const READY = '234678s33p77p';

  test('declare, then win: Riichi, Menzen Tsumo and Tanyao pay 1000 each', () => {
    let state = play(start({ hand: READY, draws: '1m3p' }), draw, riichi);
    expect(state.choosingRiichi).toBe(true);
    expect(state.riichi).toBeNull();
    state = tsumogiri(state);
    expect(state.choosingRiichi).toBe(false);
    expect(state.riichi).toMatchObject({ turn: 1 });
    expect(state.discards[0]!.riichi).toBe(true);
    state = play(state, draw, win);
    expect(state.win!.score.yaku.map((y) => y.id)).toEqual(['menzen-tsumo', 'riichi', 'tanyao']);
    expect(state.win!.score.payment).toEqual({ each: 1000, total: 3000 });
  });

  test('it can be cancelled before discarding', () => {
    const state = play(start({ hand: READY, draws: '1m' }), draw, riichi, { type: 'cancel-riichi' });
    expect(state.choosingRiichi).toBe(false);
    expect(tsumogiri(state).discards[0]!.riichi).toBe(false);
  });

  test('pressing it is accepted even when no discard would be valid', () => {
    const state = play(start({ hand: HOPELESS, draws: '2m' }), draw, riichi);
    const refused = refusal(state, discard(state.drawn!));
    expect(refused.reason).toEqual({ code: 'riichi-not-ready', discard: '2m', heldOut: [] });
    expect(refused.message).toContain('(2) ryan-man');
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-already-chosen' });
  });

  test('a tile already held four times is not a wait', () => {
    const state = play(start({ hand: '1111m234p567s', draws: '9p' }), draw, riichi);
    const refused = refusal(state, discard(state.drawn!));
    expect(refused.reason).toEqual({ code: 'riichi-not-ready', discard: '9p', heldOut: ['1m'] });
    expect(refused.message).toContain('all four');
  });

  test('it needs a draw to remain', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 1 } };
    const state = play(start({ hand: READY, draws: '1m' }, level), draw);
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-no-draws-left' });
  });

  test('a level without Riichi refuses it', () => {
    const state = play(start({ hand: READY, draws: '1m' }, { ...baby, riichi: false }), draw);
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-not-in-level' });
  });

  test('locks the hand, and a winning tile thrown away is a missed win', () => {
    let state = tsumogiri(play(start({ hand: READY, draws: '1m3p' }), draw, riichi));
    state = play(state, draw);
    expect(refusal(state, discard(state.hand[0]!)).reason).toEqual({ code: 'hand-locked' });
    expect(refusal(state, riichi).reason).toEqual({ code: 'riichi-already-declared' });
    state = tsumogiri(state);
    expect(state.discards[1]!.riichi).toBe(false);
    expect(state.missedWins).toHaveLength(1);
  });

  test('Win while still choosing the discard wins without Riichi', () => {
    const state = play(start({ hand: READY, draws: '3p' }), draw, riichi, win);
    expect(state.choosingRiichi).toBe(false);
    expect(state.win!.score.yaku.map((y) => y.id)).toEqual(['menzen-tsumo', 'tanyao']);
  });
});

test('dora indicators are shown only where the level has dora', () => {
  expect(revealedIndicators(startRound(baby, dealRound(baby, 1)))).toEqual([]);
  const junior = getLevel('junior');
  const deal = dealRound(junior, 1);
  expect(revealedIndicators(startRound(junior, deal))).toEqual([deal.doraIndicators[0]]);
});

describe('dora in a Junior round', () => {
  const junior = getLevel('junior');
  const fixed: FixedDeal = {
    hand: '234678s333p678m7p',
    draws: '1m7p',
    doraIndicators: '2p',
    uraIndicators: '6p',
  };

  test('the indicator shows from the start; uradora only after a Riichi win', () => {
    let state = play(start(fixed, junior), draw);
    expect(kinds(revealedIndicators(state))).toBe('2p');
    expect(revealedUradora(state)).toEqual([]);
    state = play(state, riichi, discard(state.drawn!), draw, win);
    expect(kinds(revealedUradora(state))).toBe('6p');
    expect(state.win!.score).toMatchObject({ dora: 3, uradora: 2 });
    expect(state.win!.groups.map(kinds)).toEqual(['678m', '333p', '234s', '678s', '77p']);
  });

  test('without Riichi there are no uradora', () => {
    let state = play(start(fixed, junior), draw);
    state = play(state, discard(state.drawn!), draw, win);
    expect(revealedUradora(state)).toEqual([]);
    expect(state.win!.score).toMatchObject({ dora: 3, uradora: 0 });
  });
});

describe('closed Kan', () => {
  const family = getLevel('family');
  const kan: Action = { type: 'kan' };
  const yakuIds = (state: RoundState) => state.win!.score.yaku.map((yaku) => yaku.id);
  // Ready on 6s and 9s, with three 1m.
  const READY = '111m234p567p78s99p';

  const playTurns = (state: RoundState, turns: number) => {
    for (let turn = 0; turn < turns; turn++) state = tsumogiri(play(state, draw));
    return state;
  };

  test('four tiles are set aside and a replacement drawn without using a draw', () => {
    let state = play(start({ hand: READY, draws: '1m', replacements: '5z' }, family), draw);
    const replacement = state.deal.replacements[0]!;
    state = play(state, kan);
    expect(state.kans.map(kinds)).toEqual(['1111m']);
    expect(kinds(state.hand)).toBe('23456799p78s');
    expect(state.drawn).toEqual(replacement);
    expect(state.phase).toBe('awaiting-discard');
    expect(state.drawsUsed).toBe(1);
    expect(drawsLeft(state)).toBe(16);
    state = tsumogiri(state);
    expect(state.discards).toMatchObject([{ turn: 1 }]);
  });

  test('a Kan may use four tiles already held, and the drawn tile joins the hand', () => {
    const state = play(start({ hand: '1111m234p567p8s99p', draws: '7s' }, family), draw, kan);
    expect(state.kans.map(kinds)).toEqual(['1111m']);
    expect(kinds(state.hand)).toBe('23456799p78s');
  });

  test('a Rinshan win, with the Kan among the groups', () => {
    const state = play(start({ hand: READY, draws: '1m', replacements: '6s' }, family), draw, kan, win);
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'rinshan']);
    expect(state.win!.groups.map(kinds)).toEqual(['1111m', '234p', '567p', '678s', '99p']);
    expect(new Set(state.win!.groups.flat().map((tile) => tile.id)).size).toBe(15);
  });

  test('with more than one Kan possible, the player chooses', () => {
    let state = play(start({ hand: '1111m2222p567s9s9p', draws: '7z' }, family), draw);
    expect(kanOptions(state)).toEqual(['1m', '2p']);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-choose', kinds: ['1m', '2p'] });
    state = play(state, { type: 'kan', kind: '2p' });
    expect(state.kans.map(kinds)).toEqual(['2222p']);
    expect(kanOptions(state)).toEqual(['1m']);
    state = play(state, kan);
    expect(state.kans.map(kinds)).toEqual(['2222p', '1111m']);
  });

  test('without four identical tiles it is refused', () => {
    const state = play(start({ hand: READY, draws: '5z' }, family), draw);
    expect(refusal(state, kan)).toMatchObject({
      reason: { code: 'kan-none' },
      message: 'Kan needs four of a kind.',
    });
    expect(refusal(state, { type: 'kan', kind: '1m' }).reason).toEqual({ code: 'kan-none' });
  });

  test('levels without Kan refuse it', () => {
    const state = play(start({ hand: '111345666p9s', draws: '1p' }), draw);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-not-in-level' });
  });

  test('refused while choosing a Riichi discard', () => {
    const state = play(start({ hand: READY, draws: '1m' }, family), draw, riichi);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-choosing-riichi' });
  });

  test('refused when no draws remain', () => {
    let state = playTurns(start({ hand: '1111m47m258p369s1p' }, family), 16);
    state = play(state, draw);
    expect(drawsLeft(state)).toBe(0);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-no-draws-left' });
  });

  test('after Riichi, the drawn tile may make a Kan that keeps the waits', () => {
    let state = play(start({ hand: READY, draws: '5z1m', replacements: '6s' }, family), draw, riichi);
    state = play(state, discard(state.drawn!), draw, kan, win);
    // The Kan ends Ippatsu; Riichi on the first turn stays Double Riichi.
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'rinshan', 'double-riichi']);
  });

  test('after Riichi, a Kan that changes the winning tiles is refused', () => {
    // 3334m waits on 2m, 4m and 5m; without the three 3s only on 4m.
    let state = play(start({ hand: '3334m789p789s555z', draws: '1p3m' }, family), draw, riichi);
    state = play(state, discard(state.drawn!), draw);
    expect(kanOptions(state)).toEqual([]);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-changes-waits', kind: '3m' });
  });

  test('after Riichi, only the tile just drawn may make a Kan', () => {
    let state = play(start({ hand: '1111m23m567p789s9p', draws: '5z7z' }, family), draw, riichi);
    state = play(state, discard(state.drawn!), draw);
    expect(refusal(state, kan).reason).toEqual({ code: 'kan-not-drawn-tile' });
  });

  test('Ippatsu is a win on the first draw after Riichi', () => {
    let state = play(start({ hand: READY, draws: '5z6s' }, family), draw, riichi);
    state = play(state, discard(state.drawn!), draw, win);
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'ippatsu', 'double-riichi']);

    state = play(start({ hand: READY, draws: '5z7z6s' }, family), draw, riichi);
    state = play(tsumogiri(play(state, discard(state.drawn!), draw)), draw, win);
    expect(yakuIds(state)).not.toContain('ippatsu');
  });

  test('a Kan after Riichi cancels Ippatsu even if the win comes later', () => {
    let state = play(start({ hand: READY, draws: '5z1m', replacements: '7z' }, family), draw, riichi);
    state = play(state, discard(state.drawn!), draw, kan);
    expect(state.riichi).toMatchObject({ ippatsu: false });
  });

  test('Double Riichi needs the first turn and no earlier Kan', () => {
    let state = tsumogiri(play(start({ hand: READY, draws: '5z7z6s' }, family), draw));
    state = play(state, draw, riichi);
    state = play(state, discard(state.drawn!), draw, win);
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'riichi', 'ippatsu']);

    state = play(start({ hand: READY, draws: '1m6s', replacements: '5z' }, family), draw, kan, riichi);
    state = play(state, discard(state.drawn!), draw, win);
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'riichi', 'ippatsu']);
  });

  test('Haitei is a win on the last draw', () => {
    let state = playTurns(start({ hand: READY, draws: '5555z6666z7777z2222m6s' }, family), 16);
    state = play(state, draw, win);
    expect(yakuIds(state)).toEqual(['menzen-tsumo', 'haitei']);
  });

  test('Tenhou is a win on the first draw, but not after a Kan', () => {
    let state = play(start({ hand: READY, draws: '6s' }, family), draw, win);
    expect(yakuIds(state)).toEqual(['tenhou']);
    state = play(start({ hand: READY, draws: '1m', replacements: '6s' }, family), draw, kan, win);
    expect(yakuIds(state)).not.toContain('tenhou');
  });

  test('a Kan from a complete hand is remembered as a missed win', () => {
    let state = play(start({ hand: '1111m23m567p678s9p', draws: '9p' }, family), draw);
    const drawn = state.drawn!;
    state = play(state, kan);
    expect(state.missedWins).toMatchObject([
      { turn: 1, winningTile: drawn, discarded: null, kan: '1m', kans: [] },
    ]);
    expect(state.missedWins[0]!.tiles).toHaveLength(14);
  });
});

describe('Riichi level rounds', () => {
  const level = getLevel('riichi');
  const kan: Action = { type: 'kan' };

  test('East and South have 18 draws, West and North 17', () => {
    const left = (['east', 'south', 'west', 'north'] as const).map((seat) =>
      drawsLeft(start({ hand: '147m258p369s1234z', seat }, level)),
    );
    expect(left).toEqual([18, 18, 17, 17]);
  });

  test('each Kan turns another indicator', () => {
    const fixed: FixedDeal = {
      seat: 'south',
      hand: '1111m2222p567s78s',
      draws: '5z5z9s',
      replacements: '7z6z',
      doraIndicators: '4z3z2z',
      uraIndicators: '9p8p7p',
    };
    let state = play(start(fixed, level), draw);
    expect(kinds(revealedIndicators(state))).toBe('4z');
    state = play(state, { type: 'kan', kind: '1m' });
    expect(kinds(revealedIndicators(state))).toBe('43z');
    state = play(state, kan);
    expect(kinds(revealedIndicators(state))).toBe('432z');
    expect(revealedUradora(state)).toEqual([]);
  });

  test('uradora match the indicators turned', () => {
    let state = play(
      start({ hand: '111m234p567p78s99p', draws: '5z1m6s', replacements: '7z', uraIndicators: '1s2s3s' }, level),
      draw,
      riichi,
    );
    state = play(state, discard(state.drawn!), draw, kan);
    state = play(tsumogiri(state), draw, win);
    expect(kinds(revealedUradora(state))).toBe('12s');
  });

  test('four Kans, then a win on the pair', () => {
    let state = play(
      start({ seat: 'west', hand: '111m222p333s444z9s', draws: '1m', replacements: '2p3s4z9s' }, level),
      draw,
    );
    state = play(state, kan, kan, kan, kan, win);
    expect(state.win!.score.yaku.map((y) => y.id)).toEqual(['suuankou', 'suukantsu']);
    expect(state.win!.groups.map(kinds)).toEqual(['1111m', '2222p', '3333s', '4444z', '99s']);
    expect(revealedIndicators(state)).toHaveLength(5);
  });
});

describe('opponents’ discards', () => {
  const level = getLevel('riichi');
  const hand = '147m258p369s1234z';
  const landed = (state: RoundState) =>
    state.opponentDiscards.map(({ seat, tile, turn }) => `${turn} ${seat} ${tile.kind}`);

  test('one from each opponent in turn order after each discard, then the next draw', () => {
    const fixed: FixedDeal = { seat: 'south', hand, draws: '5z6z7z', opponents: '1m2m3m4p5p6p' };
    let state = play(start(fixed, level), draw);
    expect(state.opponentDiscards).toEqual([]);
    expect(newestOpponentDiscards(state)).toEqual([]);

    state = tsumogiri(state);
    expect(landed(state)).toEqual(['1 west 1m', '1 north 2m', '1 east 3m']);
    expect(drawsLeft(state)).toBe(17);
    state = play(state, draw);
    expect(state.drawn!.kind).toBe('6z');

    state = tsumogiri(state);
    expect(landed(state).slice(3)).toEqual(['2 west 4p', '2 north 5p', '2 east 6p']);
    expect(newestOpponentDiscards(state).map(({ tile }) => tile.kind)).toEqual(['4p', '5p', '6p']);
    expect(play(state, draw).drawn!.kind).toBe('7z');
  });

  test.each([
    ['east', 51],
    ['west', 48],
  ] as const)('none after the last discard: as %s, %i in all', (seat, count) => {
    let state = start({ seat, hand }, level);
    const all = state.live.map((tile) => tile.id);
    while (state.phase !== 'drawn-out') {
      const coming = comingDraws(state);
      expect(coming).toHaveLength(drawsLeft(state));
      state = play(state, draw);
      expect(state.drawn).toBe(coming[0]);
      expect(comingDraws(state)).toEqual(coming.slice(1));
      state = tsumogiri(state);
    }
    expect(state.opponentDiscards).toHaveLength(count);
    expect(state.discards).toHaveLength(level.draws[seat]);
    // Straight from the wall, and every tile in one place.
    const gone = [...state.discards, ...state.opponentDiscards, ...state.live.map((tile) => ({ tile }))];
    expect(gone.map(({ tile }) => tile.id).sort((a, b) => a - b)).toEqual(all.sort((a, b) => a - b));
  });

  test('a Kan brings none, and the newest stay the newest', () => {
    const fixed: FixedDeal = { hand: '1111z456p789s45s9p', draws: '5z9m', opponents: '1m2m3m' };
    const before = play(start(fixed, level), draw);
    const kan = play(before, { type: 'kan' });
    expect(kan.opponentDiscards).toEqual([]);
    expect(comingDraws(kan)).toEqual(comingDraws(before));
    const later = play(tsumogiri(before), draw, { type: 'kan' });
    expect(newestOpponentDiscards(later)).toHaveLength(3);
  });

  test('the same seed gives the same ones', () => {
    const run = (seed: number) => {
      let state = startRound(level, dealRound(level, seed));
      while (state.phase !== 'drawn-out') state = tsumogiri(play(state, draw));
      return landed(state);
    };
    expect(run(123)).toEqual(run(123));
    expect(run(123)).not.toEqual(run(124));
  });

  test('there are none in the other levels', () => {
    for (const id of ['baby', 'junior', 'family'] as const) {
      const other = getLevel(id);
      const state = tsumogiri(play(startRound(other, dealRound(other, 1)), draw));
      expect(state.opponentDiscards).toEqual([]);
      expect(state.live).toHaveLength(dealRound(other, 1).live.length - 1);
    }
  });
});
