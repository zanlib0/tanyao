import { describe, expect, test } from 'vitest';
import { getLevel, type LevelId } from './levels';
import { parseTiles } from './notation';
import { reviewDecision, type ReviewEntry } from './review';
import { act, startRound, type Action, type RoundState } from './round';
import type { TileKind } from './tiles';
import { fixedDeal, type FixedDeal } from './wall';

function play(state: RoundState, action: Action): RoundState {
  const result = act(state, action);
  if (!result.ok) throw new Error(`${action.type} refused: ${result.refusal.message}`);
  return result.state;
}

/** Looks back on throwing `discard` out of a whole hand, the last tile written being the drawn one. */
function thrown(tiles: string, discard: TileKind, level: LevelId = 'baby', more?: FixedDeal): ReviewEntry {
  const kinds = parseTiles(tiles);
  const drawn = kinds.pop()!;
  const config = getLevel(level);
  const deal = fixedDeal(config, { ...more, hand: kinds.join(''), draws: drawn });
  const state = play(startRound(config, deal), { type: 'draw' });
  const tile = [...state.hand, state.drawn!].find(({ kind }) => kind === discard)!;
  return reviewDecision(play(state, { type: 'discard', tileId: tile.id }), 0)!;
}

const bestOf = (entry: ReviewEntry) => entry.best.map(({ tile }) => tile);

describe('one reason, the same in every reading', () => {
  test.each<[string, TileKind, LevelId, string]>([
    // A sequence, and a triplet.
    ['123m456p78s99p1s', '2m', 'baby', 'meld'],
    ['345p222s78s99p1m', '2s', 'baby', 'meld'],
    ['123m456p23s99p7m', '3s', 'baby', 'two-sided'],
    ['123m456p24s99p7m', '4s', 'baby', 'gap'],
    ['123m456p12s99p7m', '1s', 'baby', 'edge'],
    ['123m456p89s99p7m', '9s', 'baby', 'edge'],
    ['123m456p23s99p7m', '9p', 'baby', 'pair'],
  ])('a step back: %s, discarding %s', (tiles, discard, level, reason) => {
    expect(thrown(tiles, discard, level)).toMatchObject({ grade: 'step-back', reason });
  });

  test.each<[string, TileKind, TileKind[], string]>([
    // One shape too many, and a weaker one to give up.
    ['78m45899p2378s', '5p', ['8p'], 'two-sided'],
    ['125568m478p56s', '8m', ['4p'], 'gap'],
    ['359m1257p5699s', '1p', ['9m'], 'edge'],
    ['33448m55p6799s', '5p', ['8m'], 'pair'],
  ])('slower: %s, discarding %s', (tiles, discard, best, reason) => {
    const entry = thrown(tiles, discard);
    expect(bestOf(entry)).toEqual(best);
    expect(entry).toMatchObject({ grade: 'slower', reason });
  });

  test('a lone honour kept instead of a tile that could join others', () => {
    const entry = thrown('13459m49p334458s6z', '4p', 'junior');
    expect(bestOf(entry)).toEqual(['6z']);
    expect(entry).toMatchObject({ grade: 'slower', reason: 'lone-honour' });
  });

  test('a dead end', () => {
    // Ready for 3s only, and all four are gone.
    let state = startRound(
      getLevel('baby'),
      fixedDeal(getLevel('baby'), { hand: '123m456p99s24s', draws: '3s3s3s3s7m' }),
    );
    for (let turn = 1; turn <= 5; turn++) {
      state = play(state, { type: 'draw' });
      state = play(state, { type: 'discard', tileId: state.drawn!.id });
    }
    expect(reviewDecision(state, 4)).toMatchObject({ grade: 'dead-end', reason: 'dead-end' });
  });

  test('a pair of Seven Pairs', () => {
    expect(thrown('1133m5577p2299s14z', '1m', 'riichi')).toMatchObject({
      grade: 'step-back',
      reason: 'pair',
    });
  });

  test('with a Kan, which leaves fewer melds to make', () => {
    const level = getLevel('family');
    const deal = fixedDeal(level, { hand: '1111m23s234p78p99m', draws: '7z', replacements: '6z' });
    let state = play(play(startRound(level, deal), { type: 'draw' }), { type: 'kan', kind: '1m' });
    const tile = state.hand.find(({ kind }) => kind === '3s')!;
    state = play(state, { type: 'discard', tileId: tile.id });
    expect(reviewDecision(state, 1)).toMatchObject({ grade: 'step-back', reason: 'two-sided' });
  });
});

describe('no reason', () => {
  test.each<[string, string, TileKind, LevelId]>([
    ['a run of four that is a meld and one, or two shapes', '123m456p4567s9p', '4s', 'baby'],
    ['34 with a 6, or 46 with a 3', '123m456p346s99p', '4s', 'baby'],
    ['a pair with a 3, or 34 with a 4', '123m456p344s8m9p', '4s', 'baby'],
    ['the best breaks the same kind of shape', '23m67m34p67p99s1s', '1s', 'baby'],
    ['a sequence or a pair and a two-sided shape', '2334m3p223457s', '2m', 'baby'],
    ['a lone suited tile that joins more', '2347p1234689s', '9s', 'baby'],
    ['lone honours, one kind with fewer left', '19m19p19s1234567z1z', '9s', 'riichi'],
    ['a triplet beside 78, or a sequence beside a pair', '345p666s78s99p1m', '6s', 'baby'],
  ])('%s: %s, discarding %s', (_, tiles, discard, level) => {
    expect(thrown(tiles, discard, level).reason).toBeNull();
  });

  test.each<[string, TileKind, TileKind, LevelId]>([
    // The best breaks 23p, 23p, 35s and 34s: the same kind of shape as the discard.
    ['2356778p447s8s', '8s', '2p', 'baby'],
    ['5599m23556778p45s', '5s', '2p', 'junior'],
    ['345m12334p3579s22z', '7s', '3s', 'riichi'],
    ['45m678p113488s', '4m', '4s', 'baby'],
    // 67p shares the 8p with 79p.
    ['23m6679p13456s', '2m', '7p', 'baby'],
  ])('the same can be said of a best discard: %s, discarding %s, not %s', (tiles, discard, best, level) => {
    const entry = thrown(tiles, discard, level);
    expect(bestOf(entry)).toContain(best);
    expect(entry).toMatchObject({ grade: 'slower', reason: null });
  });

  test('a second lone honour, which the best discard keeps too', () => {
    const entry = thrown('345m11388p5788s67z', '3p', 'junior');
    expect(bestOf(entry)).toEqual(['6z', '7z']);
    expect(entry).toMatchObject({ grade: 'slower', reason: null });
  });

  test('a shape that nothing unseen can finish', () => {
    // 24m wants a 3m, and all four are in sight: three thrown away, one the indicator.
    const level = getLevel('junior');
    const deal = fixedDeal(level, {
      hand: '24m456p234p67s556z',
      draws: '3m3m3m9p',
      doraIndicators: '3m',
    });
    let state = startRound(level, deal);
    for (let turn = 1; turn <= 4; turn++) {
      state = play(state, { type: 'draw' });
      const tile = turn < 4 ? state.drawn! : state.hand.find(({ kind }) => kind === '2m')!;
      state = play(state, { type: 'discard', tileId: tile.id });
    }
    expect(reviewDecision(state, 3)).toMatchObject({ grade: 'step-back', reason: null });
  });

  test('a triplet given up when the best gives one up too', () => {
    // 111s or 999m must make the pair, so a meld goes either way.
    const entry = thrown('111999m56p456789s', '7s', 'junior');
    expect(bestOf(entry)).toEqual(['1m', '9m']);
    expect(entry).toMatchObject({ grade: 'step-back', reason: null });
  });

  test('best discards, missed wins and discards that are not scored', () => {
    expect(thrown('345p666s78s99p1m', '1m')).toMatchObject({ grade: 'best', reason: null });
    expect(thrown('345p666s789s99p', '3p')).toMatchObject({ grade: 'missed-win', reason: null });
  });
});
