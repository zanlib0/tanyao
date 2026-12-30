import { describe, expect, test } from 'vitest';
import { getLevel, type LevelConfig } from './levels';
import { formatTiles } from './notation';
import { handEfficiency, reviewRound, type Outcome, type ReviewEntry } from './review';
import { act, startRound, type Action, type RoundState } from './round';
import type { Tile, TileKind } from './tiles';
import { fixedDeal, type FixedDeal } from './wall';

const baby = getLevel('baby');

const start = (fixed: FixedDeal, level: LevelConfig = baby) =>
  startRound(level, fixedDeal(level, fixed));

function play(state: RoundState, ...actions: Action[]): RoundState {
  return actions.reduce((current, action) => {
    const result = act(current, action);
    if (!result.ok) throw new Error(`${action.type} refused: ${result.refusal.message}`);
    return result.state;
  }, state);
}

const draw: Action = { type: 'draw' };
const win: Action = { type: 'win' };
const riichi: Action = { type: 'riichi' };
const discard = (tile: Tile): Action => ({ type: 'discard', tileId: tile.id });

/** Draws, then discards the named kind, from the hand if it is there, else the drawn tile. */
function turn(state: RoundState, kind?: TileKind): RoundState {
  const drawn = state.phase === 'awaiting-draw' ? play(state, draw) : state;
  const tile = kind ? drawn.hand.find((held) => held.kind === kind) ?? drawn.drawn! : drawn.drawn!;
  expect(tile.kind).toBe(kind ?? tile.kind);
  return play(drawn, discard(tile));
}

const useful = (outcome: Outcome) => outcome.useful.map((u) => `${u.kind}:${u.unseen}`).join(' ');
const bestTiles = (entry: ReviewEntry) => entry.best.map((outcome) => outcome.tile);

/** The entry for the last decision made. */
const last = (state: RoundState) => reviewRound(state).entries.at(-1)!;

/** 345p 666s 78s 99p and a 1m: ready, waiting on 6s, 9s and 9p. */
const READY: FixedDeal = { hand: '345p666s78s99p', draws: '1m' };
/** No tile completes it. */
const HOPELESS = '147m258p369s1p';
/** 123m 456p 99s with 2s 4s: ready for 3s once a 7m goes. */
const CLOSED_WAIT = '123m456p99s24s';
/** A wait on either end of four in a row. */
const NOBETAN = '123m456p4567s';

describe('grades', () => {
  test('best: nothing else is as close with as many useful tiles', () => {
    const entry = last(turn(start(READY), '1m'));
    expect(entry).toMatchObject({ turn: 1, grade: 'best', efficiency: 1 });
    expect(entry.after).toMatchObject({ tile: '1m', distance: 0, count: 7 });
    expect(useful(entry.after!)).toBe('9p:2 6s:1 9s:4');
    expect(bestTiles(entry)).toEqual(['1m']);
    expect(formatTiles(entry.hand.map((tile) => tile.kind))).toBe('34599p66678s');
    expect(entry.drawn.kind).toBe('1m');
    expect(entry.kans).toEqual([]);
    expect(entry.move).toMatchObject({ type: 'discard', tile: { kind: '1m' }, riichi: false });
  });

  test('several discards can be the best', () => {
    // 345p 666s 99p with two lone characters: either can go.
    const entry = last(turn(start({ hand: '345p666s99p1m9m', draws: '5m' }), '1m'));
    // 1m with 5m and 5m with 9m both draw on seven characters, 26 tiles, and on 9p.
    expect(bestTiles(entry)).toEqual(['1m', '9m']);
    expect(entry.best.map((outcome) => outcome.count)).toEqual([28, 28]);
    expect(entry.grade).toBe('best');
  });

  test('slower: the same distance with fewer useful tiles', () => {
    // 4567s waits on 4s and 7s, six tiles; breaking it leaves three 9p.
    const entry = last(turn(start({ hand: NOBETAN, draws: '9p' }), '4s'));
    expect(entry.grade).toBe('slower');
    expect(entry.after).toMatchObject({ distance: 0, count: 3 });
    expect(bestTiles(entry)).toEqual(['9p']);
    expect(entry.best[0]!.count).toBe(6);
    expect(entry.efficiency).toBeCloseTo(3 / 6);
  });

  test('step back: further from ready than the best', () => {
    const entry = last(turn(start(READY), '3p'));
    expect(entry).toMatchObject({ grade: 'step-back', efficiency: 0 });
    expect(entry.after!.distance).toBe(1);
    expect(bestTiles(entry)).toEqual(['1m']);
  });

  test('dead end: no useful tile is left, though another discard leaves some', () => {
    // All four 3s are seen: three discarded and one more.
    let state = start({ hand: CLOSED_WAIT, draws: '3s3s3s3s7m' });
    for (let i = 0; i < 4; i++) state = turn(state);
    state = play(state, draw);
    const dead = last(turn(state, '7m'));
    expect(dead).toMatchObject({ grade: 'dead-end', efficiency: 0 });
    expect(dead.after).toMatchObject({ distance: 0, count: 0 });
    expect(useful(dead.after!)).toBe('3s:0');
    // Breaking the wait is then no step back.
    const broken = last(turn(state, '2s'));
    expect(['best', 'slower']).toContain(broken.grade);
    expect(broken.after!.distance).toBe(1);
    expect(bestTiles(broken)).not.toContain('7m');
  });

  test('with one of them unseen, waiting on it is best and breaking it a step back', () => {
    let state = start({ hand: CLOSED_WAIT, draws: '3s3s3s7m' });
    for (let i = 0; i < 3; i++) state = turn(state);
    state = play(state, draw);
    expect(last(turn(state, '7m'))).toMatchObject({ grade: 'best', after: { count: 1 } });
    expect(last(turn(state, '2s'))).toMatchObject({ grade: 'step-back', efficiency: 0 });
  });

  test('no choice: every discard leaves nothing to draw', () => {
    // A set of four kinds. Once every 1p and 9p has been drawn, all is seen.
    const level: LevelConfig = { ...baby, kinds: ['1m', '9m', '1p', '9p'] };
    let state = start({ hand: '1111m9999m11p', draws: '9p9p9p9p1p1p' }, level);
    for (let i = 0; i < 6; i++) state = turn(state);
    expect(last(state)).toMatchObject({ turn: 6, grade: 'no-choice', efficiency: null });
  });

  test('forced: after Riichi, though the Riichi discard is scored', () => {
    let state = play(start({ hand: '345p666s78s99p', draws: '1m2m' }), draw, riichi);
    state = turn(turn(state));
    const [declared, after] = reviewRound(state).entries;
    expect(declared).toMatchObject({ grade: 'best', efficiency: 1, move: { riichi: true } });
    expect(after).toMatchObject({ grade: 'forced', efficiency: null });
  });

  test('last: no draws remain', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 2 } };
    const state = turn(turn(start({ hand: HOPELESS, draws: '1m2m' }, level)));
    expect(state.phase).toBe('drawn-out');
    expect(last(state)).toMatchObject({ turn: 2, grade: 'last', efficiency: null });
  });

  test('missed win: the hand was complete, and nothing else is said of it', () => {
    const state = turn(start({ hand: '345p666s789s9p', draws: '9p' }), '3p');
    const entry = last(state);
    expect(entry).toMatchObject({ grade: 'missed-win', efficiency: null, best: [] });
    expect(entry.win!.winningTile.kind).toBe('9p');
    expect(entry.win!.groups.map((g) => formatTiles(g.map((t) => t.kind)))).toEqual([
      '345p',
      '666s',
      '789s',
      '99p',
    ]);
    expect(entry.win!.winningGroup).toBe(3);
  });

  test('a missed win comes before Riichi and the last draw', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 2 } };
    let state = play(start({ hand: '345p666s789s9p', draws: '1m9p' }, level), draw, riichi);
    state = turn(turn(state));
    expect(last(state).grade).toBe('missed-win');
  });

  test('a Kan declared on a complete hand has an entry of its own', () => {
    // 111m 123m 456p 789s 99p, held with all four 1m.
    const state = play(
      start({ hand: '1111m23m456p789s9p', draws: '9p', replacements: '1s' }, getLevel('family')),
      draw,
      { type: 'kan' },
    );
    const review = reviewRound(state);
    expect(review.missedTurns).toEqual([1]);
    expect(review.entries).toHaveLength(1);
    expect(review.entries[0]).toMatchObject({
      turn: 1,
      move: { type: 'kan', kind: '1m' },
      grade: 'missed-win',
      efficiency: null,
      after: null,
      best: [],
    });
    expect(review.entries[0]!.win!.winningTile.kind).toBe('9p');
    expect(review.entries[0]!.win!.groups.flat()).toHaveLength(14);
  });

  test('a missed Ron: the hand with the claimed tile, and who discarded it', () => {
    const fixed: FixedDeal = {
      seat: 'south',
      hand: '234m567m23p678s55s',
      draws: '5z6z7z',
      opponents: '1z4p1z2z2z2z',
    };
    const state = turn(turn(turn(start(fixed, getLevel('riichi')))));
    const review = reviewRound(state);
    expect(review.entries.map(({ grade }) => grade)).toEqual(['best', 'missed-win', 'best']);
    expect(review).toMatchObject({ efficiency: 100, missedTurns: [2] });
    const { win: passed, efficiency, drawn } = review.entries[1]!;
    expect(efficiency).toBeNull();
    expect(passed).toMatchObject({ from: 'north', winningTile: { kind: '4p' } });
    expect(passed!.groups.flat()).toHaveLength(14);
    expect(passed!.groups.flat()).not.toContain(drawn);
    expect(passed!.groups[passed!.winningGroup]).toContain(passed!.winningTile);
  });

  test('any other Kan has no entry, and the Kan stands in later ones', () => {
    let state = play(
      start({ hand: '1111m23m456p789s9p', draws: '5z', replacements: '6z' }, getLevel('family')),
      draw,
      { type: 'kan' },
    );
    expect(reviewRound(state).entries).toEqual([]);
    state = turn(state, '6z');
    const entry = last(state);
    expect(entry.kans.map((kan) => kan.map((tile) => tile.kind))).toEqual([['1m', '1m', '1m', '1m']]);
    expect(entry.hand).toHaveLength(10);
  });
});

describe('seen tiles', () => {
  const unseen = (entry: ReviewEntry, kind: TileKind) =>
    entry.after!.useful.find((u) => u.kind === kind)?.unseen;

  test('the dora indicator is seen and the uradora indicator is not', () => {
    const state = turn(
      start(
        { hand: '123m456p789s45s99p', draws: '5z', doraIndicators: '3s', uraIndicators: '6s' },
        getLevel('junior'),
      ),
      '5z',
    );
    expect(useful(last(state).after!)).toBe('3s:3 6s:4');
  });

  test('a Kan indicator counts only from the Kan on', () => {
    let state = turn(
      start(
        {
          hand: '1111z456p789s45s9p',
          draws: '5z9m',
          replacements: '9p',
          doraIndicators: '3s6s',
          uraIndicators: '3s6s',
        },
        getLevel('riichi'),
      ),
      '5z',
    );
    expect(unseen(last(state), '3s')).toBe(3);
    expect(unseen(last(state), '6s')).toBe(4);
    state = turn(play(state, draw, { type: 'kan' }), '9m');
    expect(useful(last(state).after!)).toBe('3s:3 6s:3');
  });
});

describe("opponents' discards", () => {
  // Ready for 3s and 6s once each honour goes.
  const fixed: FixedDeal = {
    hand: '123m456p789s45s99p',
    draws: '5z6z7z',
    opponents: '3s1z6s6s2z6s',
    doraIndicators: '1m',
  };

  test('are seen from the discard after they land, and not before', () => {
    let state = turn(start(fixed, getLevel('riichi')), '5z');
    expect(state.opponentDiscards).toHaveLength(3);
    // They have landed already, but the discard was made without them.
    expect(useful(last(state).after!)).toBe('3s:4 6s:4');
    state = turn(state, '6z');
    expect(useful(last(state).after!)).toBe('3s:3 6s:3');
    state = turn(state, '7z');
    expect(useful(last(state).after!)).toBe('3s:3 6s:1');
    expect(reviewRound(state).entries.map((entry) => entry.after!.count)).toEqual([8, 6, 4]);
  });

  test('can turn the best discard into a dead end', () => {
    const state = turn(
      turn(
        start(
          { hand: '123m456p789s24s99p', draws: '5z5m', opponents: '333s', doraIndicators: '3s' },
          getLevel('riichi'),
        ),
        '5z',
      ),
      '5m',
    );
    expect(last(state)).toMatchObject({ grade: 'dead-end', after: { distance: 0, count: 0 } });
  });
});

describe('hand efficiency', () => {
  test('is 100 only when every discard was the best, and 0 only when none scored', () => {
    const best = Array<number>(11).fill(1);
    // 99.52 on average, which would round up.
    expect(handEfficiency([...best, 33 / 35])).toBe(99);
    expect(handEfficiency([...best, 1])).toBe(100);
    expect(handEfficiency([...Array<number>(11).fill(0), 0.05])).toBe(1);
    expect(handEfficiency([0, 0])).toBe(0);
    expect(handEfficiency([])).toBeNull();
  });

  test('is the average of the scored discards', () => {
    // 100%, then 2 of 6: keeping the second 9p leaves only its two unseen copies.
    let state = turn(start({ hand: NOBETAN, draws: '9p9p' }), '9p');
    state = turn(state, '4s');
    expect(reviewRound(state).entries.map((e) => e.grade)).toEqual(['best', 'slower']);
    expect(reviewRound(state).efficiency).toBe(67);
  });

  test('leaves out what is not scored, and is none when nothing is', () => {
    const missed = turn(start({ hand: '345p666s789s9p', draws: '9p' }), '3p');
    expect(reviewRound(missed)).toMatchObject({ efficiency: null, missedTurns: [1] });
    const unplayed = play(start({ hand: '345p666s789s9p', draws: '9p' }), draw, win);
    expect(reviewRound(unplayed)).toEqual({
      efficiency: null,
      entries: [],
      missedTurns: [],
      riichiMissed: null,
    });
  });
});

describe('Riichi not declared', () => {
  test('notes the first turn left ready with a winning tile to draw', () => {
    const state = turn(turn(start({ hand: '147m456p789s9p', draws: '1m1m' })));
    expect(reviewRound(state).riichiMissed).toBeNull();
    const ready = turn(turn(start({ hand: '345p666s78s99p', draws: '1m2m' })));
    expect(reviewRound(ready).riichiMissed).toBe(1);
  });

  test('not when Riichi was declared later', () => {
    let state = turn(start({ hand: '345p666s78s99p', draws: '1m2m' }));
    state = turn(play(state, draw, riichi));
    expect(reviewRound(state).riichiMissed).toBeNull();
  });

  test('not when every winning tile has been seen', () => {
    let state = start({ hand: CLOSED_WAIT, draws: '3s3s3s3s7m' });
    for (let i = 0; i < 4; i++) state = turn(state);
    // All four 3s have been drawn and thrown away again, each of them a missed win.
    state = turn(state, '7m');
    expect(last(state).after!.count).toBe(0);
    expect(reviewRound(state).riichiMissed).toBeNull();
  });

  test('not on the last draw', () => {
    const level = { ...baby, draws: { ...baby.draws, east: 1 } };
    expect(reviewRound(turn(start(READY, level))).riichiMissed).toBeNull();
  });

  test('not on a turn that was a missed win', () => {
    let state = turn(start({ hand: '345p666s789s9p', draws: '9p1m' }), '9p');
    expect(reviewRound(state).riichiMissed).toBeNull();
    state = turn(state);
    expect(reviewRound(state).riichiMissed).toBe(2);
  });
});
