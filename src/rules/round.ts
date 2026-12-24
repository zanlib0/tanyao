/**
 * One hand of play: state + action gives a new state, or a refusal that says
 * why. States are never changed in place, and tiles keep their ids throughout.
 */
import { explainIncomplete, isComplete, winningTiles, type WinReading } from './analysis';
import type { LevelConfig } from './levels';
import { tileName } from './names';
import { scoreHand, type Score } from './scoring';
import { COPIES_PER_KIND, sortTiles, type Tile, type TileKind } from './tiles';
import type { Deal } from './wall';

export type RoundPhase =
  | 'awaiting-draw'
  | 'awaiting-discard'
  | 'won'
  /** The draws ran out: the hand ended as a draw. */
  | 'drawn-out';

export interface Discard {
  readonly tile: Tile;
  /** The draw it followed, from 1. */
  readonly turn: number;
  /** The Riichi discard, shown sideways. */
  readonly riichi: boolean;
}

export interface MissedWin {
  readonly turn: number;
  /** The complete hand that was held, sorted. */
  readonly tiles: readonly Tile[];
  /** The drawn tile that completed it. */
  readonly winningTile: Tile;
  readonly discarded: Tile;
}

export interface Win {
  readonly winningTile: Tile;
  /** The hand split as in `score.reading`, pair last for melds and pair. */
  readonly groups: readonly (readonly Tile[])[];
  /** Index in `groups` of the group the winning tile completes. */
  readonly winningGroup: number;
  readonly score: Score;
}

export interface RoundState {
  readonly level: LevelConfig;
  /** The round as first set out: seat, starting hand in dealt order, indicators. */
  readonly deal: Deal;
  readonly phase: RoundPhase;
  /** Sorted, without the drawn tile. */
  readonly hand: readonly Tile[];
  /** The tile just drawn, kept apart until the discard. Stays set after a win. */
  readonly drawn: Tile | null;
  /** Tiles still to be drawn, next first. The draw limit ends the round sooner. */
  readonly live: readonly Tile[];
  readonly discards: readonly Discard[];
  readonly drawsUsed: number;
  /** True between pressing Riichi and discarding. */
  readonly choosingRiichi: boolean;
  /** Set once Riichi is declared; the hand is then locked. */
  readonly riichi: { readonly turn: number } | null;
  readonly missedWins: readonly MissedWin[];
  readonly win: Win | null;
}

export type Action =
  | { readonly type: 'draw' }
  | { readonly type: 'discard'; readonly tileId: number }
  | { readonly type: 'win' }
  | { readonly type: 'riichi' }
  | { readonly type: 'cancel-riichi' };

export type RefusalReason =
  | { readonly code: 'round-over' }
  | { readonly code: 'not-drawn' }
  | { readonly code: 'already-drawn' }
  | { readonly code: 'tile-not-held' }
  | { readonly code: 'hand-locked' }
  | { readonly code: 'incomplete-hand'; readonly melds: number; readonly hasPair: boolean }
  | { readonly code: 'riichi-not-in-level' }
  | { readonly code: 'riichi-already-chosen' }
  | { readonly code: 'riichi-not-chosen' }
  | { readonly code: 'riichi-already-declared' }
  | { readonly code: 'riichi-no-draws-left' }
  | {
      readonly code: 'riichi-not-ready';
      /** The discard that was tried. */
      readonly discard: TileKind;
      /** Tiles that would complete the hand, but are all four already held. */
      readonly heldOut: readonly TileKind[];
    };

export interface Refusal {
  readonly reason: RefusalReason;
  /** For the player. */
  readonly message: string;
}

export type ActionResult =
  | { readonly ok: true; readonly state: RoundState }
  | { readonly ok: false; readonly refusal: Refusal };

export function startRound(level: LevelConfig, deal: Deal): RoundState {
  if (deal.levelId !== level.id) throw new Error(`A ${deal.levelId} deal cannot be played as ${level.id}`);
  return {
    level,
    deal,
    phase: 'awaiting-draw',
    hand: sortTiles(deal.hand),
    drawn: null,
    live: deal.live,
    discards: [],
    drawsUsed: 0,
    choosingRiichi: false,
    riichi: null,
    missedWins: [],
    win: null,
  };
}

export function drawsLeft(state: RoundState): number {
  return state.level.draws[state.deal.seat] - state.drawsUsed;
}

/** The dora indicators turned face up so far. */
export function revealedIndicators(state: RoundState): readonly Tile[] {
  // Kan dora will turn more once Kan exists.
  return state.level.dora ? state.deal.doraIndicators.slice(0, 1) : [];
}

/** The uradora indicators, turned only once a hand is won after Riichi. */
export function revealedUradora(state: RoundState): readonly Tile[] {
  if (!state.win || !state.riichi || !state.level.dora) return [];
  return state.deal.uraIndicators.slice(0, revealedIndicators(state).length);
}

const accept = (state: RoundState): ActionResult => ({ ok: true, state });

const refuse = (reason: RefusalReason, message: string): ActionResult => ({
  ok: false,
  refusal: { reason, message },
});

const kindsOf = (tiles: readonly Tile[]) => tiles.map((tile) => tile.kind);

function draw(state: RoundState): ActionResult {
  if (state.phase !== 'awaiting-draw') {
    return refuse({ code: 'already-drawn' }, 'You have already drawn. Discard a tile.');
  }
  const [drawn, ...live] = state.live;
  if (!drawn) throw new Error('The wall is empty before the draw limit');
  return accept({
    ...state,
    phase: 'awaiting-discard',
    drawn,
    live,
    drawsUsed: state.drawsUsed + 1,
  });
}

/** Why the hand left after a discard cannot declare Riichi, if it cannot. */
function riichiObstacle(level: LevelConfig, kept: readonly Tile[], discarded: Tile): ActionResult | null {
  const hand = { concealed: kindsOf(kept) };
  if (winningTiles(hand, level).length > 0) return null;

  const heldOut = level.kinds.filter(
    (kind) =>
      hand.concealed.filter((held) => held === kind).length === COPIES_PER_KIND &&
      isComplete({ concealed: [...hand.concealed, kind] }, level),
  );
  const after = `Riichi needs a ready hand. After discarding ${tileName(discarded.kind)}`;
  return refuse(
    { code: 'riichi-not-ready', discard: discarded.kind, heldOut },
    heldOut.length > 0
      ? `${after}, only ${heldOut.map(tileName).join(' or ')} would complete it, and you already hold all four.`
      : `${after}, no tile would complete your hand.`,
  );
}

function discard(state: RoundState, drawn: Tile, tileId: number): ActionResult {
  const held = [...state.hand, drawn];
  const tile = held.find((candidate) => candidate.id === tileId);
  if (!tile) return refuse({ code: 'tile-not-held' }, 'That tile is not in your hand.');
  if (state.riichi && tile.id !== drawn.id) {
    return refuse(
      { code: 'hand-locked' },
      'After Riichi your hand is locked. Declare a win or discard the tile you drew.',
    );
  }

  const kept = held.filter((candidate) => candidate.id !== tileId);
  if (state.choosingRiichi) {
    const obstacle = riichiObstacle(state.level, kept, tile);
    if (obstacle) return obstacle;
  }

  const turn = state.drawsUsed;
  const missed = isComplete({ concealed: kindsOf(held) }, state.level);
  return accept({
    ...state,
    phase: drawsLeft(state) > 0 ? 'awaiting-draw' : 'drawn-out',
    hand: sortTiles(kept),
    drawn: null,
    discards: [...state.discards, { tile, turn, riichi: state.choosingRiichi }],
    choosingRiichi: false,
    riichi: state.choosingRiichi ? { turn } : state.riichi,
    missedWins: missed
      ? [...state.missedWins, { turn, tiles: sortTiles(held), winningTile: drawn, discarded: tile }]
      : state.missedWins,
  });
}

/** Sorts physical tiles into the groups of a reading. */
function groupTiles(
  reading: WinReading,
  tiles: readonly Tile[],
  winningTile: Tile,
): { groups: Tile[][]; winningGroup: number } {
  let kinds: readonly (readonly TileKind[])[];
  let winningGroup: number;
  if (reading.shape === 'standard') {
    kinds = [...reading.melds.map((meld) => meld.tiles), [reading.pair, reading.pair]];
    winningGroup = reading.completes === 'pair' ? reading.melds.length : reading.completes;
  } else {
    kinds =
      reading.shape === 'seven-pairs'
        ? reading.pairs.map((kind) => [kind, kind])
        : [...new Set(sortTiles(tiles).map((tile) => tile.kind))].map((kind) =>
            kind === reading.pair ? [kind, kind] : [kind],
          );
    winningGroup = kinds.findIndex((group) => group[0] === winningTile.kind);
  }

  // The winning tile goes to its own group; the rest are taken in turn.
  const pool = sortTiles(tiles.filter((tile) => tile.id !== winningTile.id));
  const groups = kinds.map((group, index) => {
    let winningLeft = index === winningGroup;
    return group.map((kind) => {
      if (winningLeft && kind === winningTile.kind) {
        winningLeft = false;
        return winningTile;
      }
      return pool.splice(
        pool.findIndex((tile) => tile.kind === kind),
        1,
      )[0]!;
    });
  });
  return { groups, winningGroup };
}

function declareWin(state: RoundState, drawn: Tile): ActionResult {
  const held = [...state.hand, drawn];
  const hand = { concealed: kindsOf(held) };
  const score = scoreHand(
    hand,
    drawn.kind,
    {
      selfDrawn: true,
      riichi: state.riichi !== null,
      doraIndicators: kindsOf(revealedIndicators(state)),
      uraIndicators: kindsOf(state.deal.uraIndicators.slice(0, revealedIndicators(state).length)),
    },
    state.level,
  );
  if (!score) {
    const { melds, hasPair, message } = explainIncomplete(hand, state.level);
    return refuse({ code: 'incomplete-hand', melds, hasPair }, message);
  }
  return accept({
    ...state,
    phase: 'won',
    choosingRiichi: false,
    win: { winningTile: drawn, ...groupTiles(score.reading, held, drawn), score },
  });
}

function chooseRiichi(state: RoundState): ActionResult {
  if (!state.level.riichi) {
    return refuse({ code: 'riichi-not-in-level' }, `${state.level.name} does not use Riichi.`);
  }
  if (state.riichi) {
    return refuse({ code: 'riichi-already-declared' }, 'You have already declared Riichi.');
  }
  if (state.choosingRiichi) {
    return refuse({ code: 'riichi-already-chosen' }, 'Now choose the tile to discard.');
  }
  if (drawsLeft(state) === 0) {
    return refuse(
      { code: 'riichi-no-draws-left' },
      'Riichi needs at least one draw remaining, and this was your last.',
    );
  }
  // Whether a ready hand is possible is checked at the discard, so as not to hint.
  return accept({ ...state, choosingRiichi: true });
}

export function act(state: RoundState, action: Action): ActionResult {
  if (state.phase === 'won' || state.phase === 'drawn-out') {
    return refuse({ code: 'round-over' }, 'This hand is over.');
  }
  if (action.type === 'draw') return draw(state);
  if (action.type === 'cancel-riichi') {
    return state.choosingRiichi
      ? accept({ ...state, choosingRiichi: false })
      : refuse({ code: 'riichi-not-chosen' }, 'There is no Riichi to cancel.');
  }

  const { drawn } = state;
  if (!drawn) return refuse({ code: 'not-drawn' }, 'Draw a tile first.');
  switch (action.type) {
    case 'discard':
      return discard(state, drawn, action.tileId);
    case 'win':
      return declareWin(state, drawn);
    case 'riichi':
      return chooseRiichi(state);
  }
}
