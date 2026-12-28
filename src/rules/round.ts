/**
 * One hand of play: state + action gives a new state, or a refusal that says
 * why. States are never changed in place, and tiles keep their ids throughout.
 */
import {
  explainIncomplete,
  isComplete,
  winningTiles,
  type HandKinds,
  type WinReading,
} from './analysis';
import { discardedWait } from './furiten';
import type { LevelConfig } from './levels';
import { tileName } from './names';
import { compareScores, scoreHand, type Score } from './scoring';
import {
  COPIES_PER_KIND,
  opponentSeats,
  sortTiles,
  type Tile,
  type TileKind,
  type Wind,
} from './tiles';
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

export interface OpponentDiscard {
  readonly tile: Tile;
  /** The turn of the player's discard that it followed. */
  readonly turn: number;
  readonly seat: Wind;
}

export interface MissedWin {
  readonly turn: number;
  /** The complete hand that was held, sorted, without its Kans. */
  readonly tiles: readonly Tile[];
  readonly kans: readonly (readonly Tile[])[];
  /** The drawn tile, or an opponent's discard, that completed it. */
  readonly winningTile: Tile;
  /** Who discarded the winning tile; null for a self-draw. */
  readonly from: Wind | null;
  /** How the hand was given up: by a discard, or by declaring a Kan of this kind. */
  readonly discarded: Tile | null;
  readonly kan: TileKind | null;
}

/** What was held when a tile was given up, or a Kan declared: what a review looks back on. */
export interface Decision {
  readonly turn: number;
  /** Sorted, without the drawn tile or the Kans. */
  readonly hand: readonly Tile[];
  readonly drawn: Tile;
  readonly kans: readonly (readonly Tile[])[];
  /** The tile discarded, or null for a Kan. */
  readonly discard: Tile | null;
  /** Whether it was the Riichi discard. */
  readonly riichi: boolean;
  /** The kind of the Kan, or null for a discard. */
  readonly kan: TileKind | null;
  /** The win the move gave up, if there was one. */
  readonly missed: Win | null;
}

export interface Win {
  readonly winningTile: Tile;
  /** Who discarded the winning tile, by Ron; null for a self-draw. */
  readonly from: Wind | null;
  /** The hand split as in `score.reading`: Kans first and the pair last, for melds and pair. */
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
  /** Sorted, without the drawn tile or the Kans. */
  readonly hand: readonly Tile[];
  /** The tile just drawn, kept apart until the discard. Stays set after a win, though a Ron leaves it out. */
  readonly drawn: Tile | null;
  /** Whether `drawn` is a Kan replacement tile. */
  readonly rinshan: boolean;
  /** Closed Kans in the order declared, four tiles each. Each used one replacement tile. */
  readonly kans: readonly (readonly Tile[])[];
  /** The rest of the wall, next first, opponents' discards included. The draw limit ends the round sooner. */
  readonly live: readonly Tile[];
  readonly discards: readonly Discard[];
  /** In the order they landed. */
  readonly opponentDiscards: readonly OpponentDiscard[];
  readonly drawsUsed: number;
  /** True between pressing Riichi and discarding. */
  readonly choosingRiichi: boolean;
  /** Set once Riichi is declared; the hand is then locked. */
  readonly riichi: {
    readonly turn: number;
    /** Declared on the first turn with no Kan before it. */
    readonly double: boolean;
    /** No Kan since. Ippatsu also needs the win to be on the next draw. */
    readonly ippatsu: boolean;
  } | null;
  readonly missedWins: readonly MissedWin[];
  /** Every discard and Kan, in order of play. */
  readonly decisions: readonly Decision[];
  readonly win: Win | null;
}

export type Action =
  | { readonly type: 'draw' }
  | { readonly type: 'discard'; readonly tileId: number }
  | { readonly type: 'win' }
  | { readonly type: 'riichi' }
  | { readonly type: 'cancel-riichi' }
  /** The kind may be left out: the only possible Kan is made, or a choice asked for. */
  | { readonly type: 'kan'; readonly kind?: TileKind };

/** Why the player cannot Ron, whatever tile is claimed. */
export interface Furiten {
  /** A winning tile among their own discards, or one passed up since Riichi. */
  readonly cause: 'discarded' | 'passed-up';
  readonly kind: TileKind;
}

export type RefusalReason =
  | { readonly code: 'round-over' }
  | { readonly code: 'not-drawn' }
  | { readonly code: 'already-drawn' }
  | { readonly code: 'tile-not-held' }
  | { readonly code: 'hand-locked' }
  | { readonly code: 'incomplete-hand'; readonly melds: number; readonly hasPair: boolean }
  | { readonly code: 'ron-no-yaku' }
  | ({ readonly code: 'ron-furiten' } & Furiten)
  | { readonly code: 'riichi-not-in-level' }
  | { readonly code: 'riichi-already-chosen' }
  | { readonly code: 'riichi-not-chosen' }
  | { readonly code: 'riichi-already-declared' }
  | { readonly code: 'riichi-no-draws-left' }
  | { readonly code: 'kan-not-in-level' }
  | { readonly code: 'kan-choosing-riichi' }
  | { readonly code: 'kan-no-draws-left' }
  | { readonly code: 'kan-none' }
  | { readonly code: 'kan-choose'; readonly kinds: readonly TileKind[] }
  | { readonly code: 'kan-not-drawn-tile' }
  | { readonly code: 'kan-changes-waits'; readonly kind: TileKind }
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
    rinshan: false,
    kans: [],
    live: deal.live,
    discards: [],
    opponentDiscards: [],
    drawsUsed: 0,
    choosingRiichi: false,
    riichi: null,
    missedWins: [],
    decisions: [],
    win: null,
  };
}

export function drawsLeft(state: RoundState): number {
  return state.level.draws[state.deal.seat] - state.drawsUsed;
}

/** The tiles the player has still to draw, next first, without those the opponents will discard. */
export function comingDraws(state: RoundState): readonly Tile[] {
  const { opponents } = state.level;
  const next = state.phase === 'awaiting-draw' ? 0 : opponents;
  return state.live
    .filter((_, at) => at % (1 + opponents) === next)
    .slice(0, drawsLeft(state));
}

/** The opponents' discards since the player's last, in turn order. */
export function newestOpponentDiscards(state: RoundState): readonly OpponentDiscard[] {
  const turn = state.discards.at(-1)?.turn;
  return state.opponentDiscards.filter((discarded) => discarded.turn === turn);
}

/** The discards a Ron can still take: the newest, until the player discards or declares a Kan. */
function claimableDiscards(state: RoundState): readonly OpponentDiscard[] {
  return state.rinshan ? [] : newestOpponentDiscards(state);
}

/** The dora indicators turned face up so far. */
export function revealedIndicators(state: RoundState): readonly Tile[] {
  if (!state.level.dora) return [];
  return state.deal.doraIndicators.slice(0, state.level.kanDora ? 1 + state.kans.length : 1);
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

const kanKinds = (kans: readonly (readonly Tile[])[]) => kans.map((kan) => kan[0]!.kind);

/** The concealed tiles and the Kans, as the analysis wants them. */
const handOf = (concealed: readonly Tile[], kans: readonly (readonly Tile[])[]) => ({
  concealed: kindsOf(concealed),
  kans: kanKinds(kans),
});

function draw(state: RoundState): ActionResult {
  if (state.phase !== 'awaiting-draw') {
    return refuse({ code: 'already-drawn' }, 'Discard first.');
  }
  const [drawn, ...live] = state.live;
  if (!drawn) throw new Error('The wall is empty before the draw limit');
  return accept({
    ...state,
    phase: 'awaiting-discard',
    drawn,
    rinshan: false,
    live,
    drawsUsed: state.drawsUsed + 1,
  });
}

/** Why the hand left after a discard cannot declare Riichi, if it cannot. */
function riichiObstacle(
  level: LevelConfig,
  hand: HandKinds,
  discarded: Tile,
): ActionResult | null {
  if (winningTiles(hand, level).length > 0) return null;

  const heldOut = level.kinds.filter(
    (kind) =>
      (hand.kans?.includes(kind) ||
        hand.concealed.filter((held) => held === kind).length === COPIES_PER_KIND) &&
      isComplete({ concealed: [...hand.concealed, kind], kans: hand.kans }, level),
  );
  return refuse(
    { code: 'riichi-not-ready', discard: discarded.kind, heldOut },
    heldOut.length > 0
      ? `You hold all four ${heldOut.map(tileName).join(' and ')}.`
      : `Not ready after discarding ${tileName(discarded.kind)}.`,
  );
}

function discard(state: RoundState, drawn: Tile, tileId: number): ActionResult {
  const held = [...state.hand, drawn];
  const tile = held.find((candidate) => candidate.id === tileId);
  if (!tile) return refuse({ code: 'tile-not-held' }, 'Not in your hand.');
  if (state.riichi && tile.id !== drawn.id) {
    return refuse(
      { code: 'hand-locked' },
      'Hand locked.',
    );
  }

  const kept = held.filter((candidate) => candidate.id !== tileId);
  if (state.choosingRiichi) {
    const obstacle = riichiObstacle(state.level, handOf(kept, state.kans), tile);
    if (obstacle) return obstacle;
  }

  const turn = state.drawsUsed;
  const goesOn = drawsLeft(state) > 0;
  const landing = state.live.slice(0, goesOn ? state.level.opponents : 0);
  const seats = opponentSeats(state.deal.seat);
  return accept({
    ...state,
    phase: goesOn ? 'awaiting-draw' : 'drawn-out',
    hand: sortTiles(kept),
    drawn: null,
    rinshan: false,
    live: state.live.slice(landing.length),
    discards: [...state.discards, { tile, turn, riichi: state.choosingRiichi }],
    opponentDiscards: [
      ...state.opponentDiscards,
      ...landing.map((landed, at) => ({ tile: landed, turn, seat: seats[at]! })),
    ],
    choosingRiichi: false,
    riichi: state.choosingRiichi
      ? { turn, double: turn === 1 && state.kans.length === 0, ippatsu: true }
      : state.riichi,
    ...decided(state, drawn, { discard: tile, riichi: state.choosingRiichi, kan: null }),
  });
}

/** Records a move that was accepted, from the state it was made in, with any win it gave up. */
function decided(
  state: RoundState,
  drawn: Tile,
  move: Pick<Decision, 'discard' | 'riichi' | 'kan'>,
): Pick<RoundState, 'decisions' | 'missedWins'> {
  const { hand, kans, drawsUsed: turn } = state;
  const missed = availableWin(state, drawn);
  return {
    decisions: [...state.decisions, { turn, hand, drawn, kans, ...move, missed }],
    missedWins: missed
      ? [
          ...state.missedWins,
          {
            turn,
            tiles: sortTiles([...hand, missed.winningTile]),
            kans,
            winningTile: missed.winningTile,
            from: missed.from,
            discarded: move.discard,
            kan: move.kan,
          },
        ]
      : state.missedWins,
  };
}

/** Whether a Kan of this kind, after Riichi, leaves the same winning tiles. */
function keepsWaits(state: RoundState, drawn: Tile, kind: TileKind): boolean {
  const before = handOf(state.hand, state.kans);
  const concealed = kindsOf([...state.hand, drawn]).filter((held) => held !== kind);
  const after = { concealed, kans: [...kanKinds(state.kans), kind] };
  return (
    winningTiles(before, state.level).join() === winningTiles(after, state.level).join()
  );
}

/** Kinds held four times among the hand and the drawn tile, in hand order. */
function fours(state: RoundState): TileKind[] {
  const held = state.drawn ? kindsOf([...state.hand, state.drawn]) : [];
  return state.level.kinds.filter(
    (kind) => held.filter((other) => other === kind).length === COPIES_PER_KIND,
  );
}

/** The kinds a Kan can be declared with now. */
export function kanOptions(state: RoundState): TileKind[] {
  const { drawn } = state;
  if (!state.level.closedKan || !drawn || state.phase !== 'awaiting-discard') return [];
  if (state.choosingRiichi || drawsLeft(state) === 0) return [];
  const held = fours(state);
  if (!state.riichi) return held;
  return held.filter((kind) => kind === drawn.kind && keepsWaits(state, drawn, kind));
}

/** Why no Kan of the wanted kind (or of any) can be made. */
function kanObstacle(state: RoundState, drawn: Tile, wanted?: TileKind): ActionResult {
  const held = fours(state).filter((kind) => !wanted || kind === wanted);
  if (held.length === 0) {
    return refuse({ code: 'kan-none' }, 'Kan needs four of a kind.');
  }
  // Only Riichi stands between four held tiles and a Kan.
  if (!held.includes(drawn.kind)) {
    return refuse(
      { code: 'kan-not-drawn-tile' },
      'Kan needs the drawn tile after Riichi.',
    );
  }
  return refuse(
    { code: 'kan-changes-waits', kind: drawn.kind },
    'That Kan would change your wait.',
  );
}

function declareKan(state: RoundState, drawn: Tile, wanted?: TileKind): ActionResult {
  if (!state.level.closedKan) {
    return refuse({ code: 'kan-not-in-level' }, `No Kan in ${state.level.name}.`);
  }
  if (state.choosingRiichi) {
    return refuse(
      { code: 'kan-choosing-riichi' },
      'Finish or cancel Riichi first.',
    );
  }
  if (drawsLeft(state) === 0) {
    return refuse(
      { code: 'kan-no-draws-left' },
      'No draws left for a Kan.',
    );
  }

  const options = kanOptions(state);
  if (!wanted && options.length > 1) {
    return refuse({ code: 'kan-choose', kinds: options }, 'Which Kan?');
  }
  const kind = wanted ?? options[0];
  if (!kind || !options.includes(kind)) return kanObstacle(state, drawn, wanted);

  const held = [...state.hand, drawn];
  const replacement = state.deal.replacements[state.kans.length];
  if (!replacement) throw new Error('There is no replacement tile left');
  return accept({
    ...state,
    hand: sortTiles(held.filter((tile) => tile.kind !== kind)),
    kans: [...state.kans, sortTiles(held.filter((tile) => tile.kind === kind))],
    drawn: replacement,
    rinshan: true,
    riichi: state.riichi && { ...state.riichi, ippatsu: false },
    ...decided(state, drawn, { discard: null, riichi: false, kan: kind }),
  });
}

/** Sorts physical tiles into the groups of a reading. */
export function groupTiles(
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

/** The score of the hand with this winning tile, drawn or claimed; null if that does not complete it. */
function scoreWith(state: RoundState, winningTile: Tile, selfDrawn: boolean): Score | null {
  const turned = revealedIndicators(state).length;
  const { riichi, drawsUsed } = state;
  return scoreHand(
    handOf([...state.hand, winningTile], state.kans),
    winningTile.kind,
    {
      selfDrawn,
      seat: state.deal.seat,
      riichi: riichi !== null,
      doubleRiichi: riichi?.double === true,
      // The discards that land after Riichi come just before the next draw, in the same turn.
      ippatsu: riichi?.ippatsu === true && riichi.turn === drawsUsed - 1,
      haitei: drawsLeft(state) === 0 && !state.rinshan,
      rinshan: state.rinshan,
      firstDraw: drawsUsed === 1 && state.kans.length === 0,
      doraIndicators: kindsOf(revealedIndicators(state)),
      uraIndicators: kindsOf(state.deal.uraIndicators.slice(0, turned)),
    },
    state.level,
  );
}

function winWith(state: RoundState, winningTile: Tile, from: Wind | null, score: Score): Win {
  const tiles = [...state.hand, winningTile, ...state.kans.flat()];
  return { winningTile, from, ...groupTiles(score.reading, tiles, winningTile), score };
}

function furiten(state: RoundState): Furiten | null {
  const waits = winningTiles(handOf(state.hand, state.kans), state.level);
  const completes = ({ tile }: { readonly tile: Tile }) => waits.includes(tile.kind);
  const discarded = discardedWait(waits, state.discards.map(({ tile }) => tile.kind));
  if (discarded) return { cause: 'discarded', kind: discarded };

  // The hand is locked after Riichi, so its waits were the same all along.
  const { riichi } = state;
  const claimable = claimableDiscards(state);
  const passedUp =
    riichi &&
    state.opponentDiscards.find(
      (other) => other.turn >= riichi.turn && !claimable.includes(other) && completes(other),
    );
  return passedUp ? { cause: 'passed-up', kind: passedUp.tile.kind } : null;
}

/** The highest-scoring discard that completes the hand, even if a Ron on it is not allowed. */
function bestRon(state: RoundState) {
  const [best] = claimableDiscards(state)
    .flatMap(({ tile, seat }) => {
      const score = scoreWith(state, tile, false);
      return score ? [{ tile, seat, score }] : [];
    })
    // On a tie the first to land stands.
    .sort((a, b) => compareScores(b.score, a.score));
  return best;
}

/** What Win takes: the player's own draw first, otherwise the best Ron allowed. */
function availableWin(state: RoundState, drawn: Tile): Win | null {
  const selfDraw = scoreWith(state, drawn, true);
  if (selfDraw) return winWith(state, drawn, null, selfDraw);

  const ron = bestRon(state);
  if (!ron || ron.score.yaku.length === 0 || furiten(state)) return null;
  return winWith(state, ron.tile, ron.seat, ron.score);
}

function declareWin(state: RoundState, drawn: Tile): ActionResult {
  const win = availableWin(state, drawn);
  if (win) return accept({ ...state, phase: 'won', choosingRiichi: false, win });

  const ron = bestRon(state);
  if (!ron) {
    const held = handOf([...state.hand, drawn], state.kans);
    const { melds, hasPair, message } = explainIncomplete(held, state.level);
    return refuse({ code: 'incomplete-hand', melds, hasPair }, message);
  }
  if (ron.score.yaku.length === 0) return refuse({ code: 'ron-no-yaku' }, 'A Ron needs a yaku.');
  // Nothing else keeps a Ron with a yaku from being taken.
  const barred = furiten(state)!;
  const did = barred.cause === 'discarded' ? 'discarded' : 'passed up';
  return refuse(
    { code: 'ron-furiten', ...barred },
    `Furiten: you ${did} ${tileName(barred.kind)}.`,
  );
}

function chooseRiichi(state: RoundState): ActionResult {
  if (!state.level.riichi) {
    return refuse({ code: 'riichi-not-in-level' }, `No Riichi in ${state.level.name}.`);
  }
  if (state.riichi) {
    return refuse({ code: 'riichi-already-declared' }, 'Already in Riichi.');
  }
  if (state.choosingRiichi) {
    return refuse({ code: 'riichi-already-chosen' }, 'Choose a discard.');
  }
  if (drawsLeft(state) === 0) {
    return refuse(
      { code: 'riichi-no-draws-left' },
      'No draws left for Riichi.',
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
      : refuse({ code: 'riichi-not-chosen' }, 'No Riichi to cancel.');
  }

  const { drawn } = state;
  if (!drawn) return refuse({ code: 'not-drawn' }, 'Draw first.');
  switch (action.type) {
    case 'discard':
      return discard(state, drawn, action.tileId);
    case 'win':
      return declareWin(state, drawn);
    case 'riichi':
      return chooseRiichi(state);
    case 'kan':
      return declareKan(state, drawn, action.kind);
  }
}
