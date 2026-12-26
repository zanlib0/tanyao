/**
 * Looking back over a finished hand, one discard at a time. The measure is
 * ukeire: how many unseen tiles bring the hand closer to ready. It looks no
 * further than the next useful tile and ignores what the hand would score.
 *
 * During play a decision is looked at only once it has been made.
 */
import { isComplete } from './analysis';
import { distanceToReady, usefulKinds } from './distance';
import { groupTiles, revealedIndicators, type Decision, type RoundState, type Win } from './round';
import { scoreHand } from './scoring';
import { COPIES_PER_KIND, type Tile, type TileKind } from './tiles';

export type Grade =
  /** As close to ready as can be, with as many useful tiles. */
  | 'best'
  | 'slower'
  | 'dead-end'
  | 'step-back'
  /** Every discard left nothing unseen to draw. */
  | 'no-choice'
  /** After Riichi. */
  | 'forced'
  /** No draws remained. */
  | 'last'
  | 'missed-win';

export interface UsefulTile {
  readonly kind: TileKind;
  /** Copies not yet seen, which may be none. */
  readonly unseen: number;
}

/** What discarding a tile of this kind leaves. */
export interface Outcome {
  readonly tile: TileKind;
  readonly distance: number;
  readonly useful: readonly UsefulTile[];
  /** The unseen copies of all the useful tiles together. */
  readonly count: number;
}

export interface ReviewEntry {
  readonly turn: number;
  /** Held before the move, sorted, without the drawn tile or the Kans. */
  readonly hand: readonly Tile[];
  readonly drawn: Tile;
  readonly kans: readonly (readonly Tile[])[];
  readonly move:
    | { readonly type: 'discard'; readonly tile: Tile; readonly riichi: boolean }
    | { readonly type: 'kan'; readonly kind: TileKind };
  readonly grade: Grade;
  /** From 0 to 1, or null where the discard is not scored. */
  readonly efficiency: number | null;
  /** What the discard made left; null for a Kan. */
  readonly after: Outcome | null;
  /** Every best discard, in hand order. None for a missed win. */
  readonly best: readonly Outcome[];
  /** The complete hand of a missed win, in its groups. */
  readonly win: Pick<Win, 'winningTile' | 'groups' | 'winningGroup' | 'score'> | null;
}

export interface Review {
  /** The average of the scored discards, as a whole percentage; null if none was. 100 only if all were best. */
  readonly efficiency: number | null;
  /** Discards, and Kans that passed a win by, in the order of play. */
  readonly entries: readonly ReviewEntry[];
  /** The turns on which a complete hand was given up. */
  readonly missedTurns: readonly number[];
  /** The first turn Riichi could usefully have been declared, if it never was. */
  readonly riichiMissed: number | null;
}

const kindsOf = (tiles: readonly Tile[]) => tiles.map((tile) => tile.kind);

/** Every discard that could have been made, one for each kind held. */
function outcomes(state: RoundState, at: number): Outcome[] {
  const { level } = state;
  const { turn, hand, drawn, kans } = state.decisions[at]!;
  const held = [...hand, drawn];
  const kanKinds = kans.map((kan) => kan[0]!.kind);

  const earlier = state.decisions.slice(0, at).flatMap(({ discard }) => (discard ? [discard] : []));
  // Those that landed after this discard could not have been known.
  const opponents = state.opponentDiscards.filter((other) => other.turn < turn).map(({ tile }) => tile);
  const indicators = revealedIndicators({ ...state, kans });
  const seen = new Map<TileKind, number>();
  for (const { kind } of [...held, ...kans.flat(), ...earlier, ...opponents, ...indicators]) {
    seen.set(kind, (seen.get(kind) ?? 0) + 1);
  }

  return level.kinds
    .filter((kind) => held.some((tile) => tile.kind === kind))
    .map((tile) => {
      const concealed = kindsOf(held);
      concealed.splice(concealed.indexOf(tile), 1);
      const rest = { concealed, kans: kanKinds };
      const useful = usefulKinds(rest, level).map((kind) => ({
        kind,
        unseen: COPIES_PER_KIND - (seen.get(kind) ?? 0),
      }));
      return {
        tile,
        distance: distanceToReady(rest, level),
        useful,
        count: useful.reduce((sum, { unseen }) => sum + unseen, 0),
      };
    });
}

/** The discards that leave something to draw, or all of them if none does. */
function bestOf(all: readonly Outcome[]): Outcome[] {
  const open = all.filter((outcome) => outcome.count > 0);
  const among = open.length > 0 ? open : all;
  const distance = Math.min(...among.map((outcome) => outcome.distance));
  const closest = among.filter((outcome) => outcome.distance === distance);
  const count = Math.max(...closest.map((outcome) => outcome.count));
  return closest.filter((outcome) => outcome.count === count);
}

function graded(made: Outcome, best: Outcome): { grade: Grade; efficiency: number | null } {
  if (best.count === 0) return { grade: 'no-choice', efficiency: null };
  if (made.count === 0) return { grade: 'dead-end', efficiency: 0 };
  if (made.distance > best.distance) return { grade: 'step-back', efficiency: 0 };
  if (made.count < best.count) return { grade: 'slower', efficiency: made.count / best.count };
  return { grade: 'best', efficiency: 1 };
}

/** The complete hand a decision gave up, read the way that would have scored most. */
function passedBy(state: RoundState, { hand, drawn, kans }: Decision): ReviewEntry['win'] {
  const held = [...hand, drawn];
  const complete = { concealed: kindsOf(held), kans: kans.map((kan) => kan[0]!.kind) };
  if (!isComplete(complete, state.level)) return null;
  const score = scoreHand(
    complete,
    drawn.kind,
    { selfDrawn: true, riichi: false, seat: state.deal.seat },
    state.level,
  )!;
  return { winningTile: drawn, score, ...groupTiles(score.reading, [...held, ...kans.flat()], drawn) };
}

/**
 * One decision looked back on, by its place in `state.decisions`, or null for a
 * Kan that passed nothing by. Later play never changes the answer.
 */
export function reviewDecision(state: RoundState, at: number): ReviewEntry | null {
  const decision = state.decisions[at]!;
  const { turn, hand, drawn, kans, discard, kan } = decision;
  const win = passedBy(state, decision);
  // A Kan is only looked back on when it passed a win by.
  if (!discard && !win) return null;

  const all = discard ? outcomes(state, at) : [];
  const after = all.find((outcome) => outcome.tile === discard?.kind) ?? null;
  const move = discard
    ? ({ type: 'discard', tile: discard, riichi: decision.riichi } as const)
    : ({ type: 'kan', kind: kan! } as const);
  const base = { turn, hand, drawn, kans, move, after, win };
  if (win) return { ...base, grade: 'missed-win', efficiency: null, best: [] };

  const best = bestOf(all);
  const locked = state.decisions.slice(0, at).some((earlier) => earlier.riichi);
  const out = turn >= state.level.draws[state.deal.seat];
  return {
    ...base,
    best,
    ...(locked
      ? { grade: 'forced', efficiency: null }
      : out
        ? { grade: 'last', efficiency: null }
        : graded(after!, best[0]!)),
  };
}

/**
 * The average as a whole percentage. Rounding never reaches 100 unless every
 * discard was the best, nor 0 unless none kept anything open.
 */
export function handEfficiency(scored: readonly number[]): number | null {
  if (scored.length === 0) return null;
  if (scored.every((value) => value === 1)) return 100;
  if (scored.every((value) => value === 0)) return 0;
  const average = scored.reduce((sum, value) => sum + value, 0) / scored.length;
  return Math.min(99, Math.max(1, Math.round(100 * average)));
}

export function reviewRound(state: RoundState): Review {
  const entries = state.decisions.flatMap((_, at) => reviewDecision(state, at) ?? []);
  const scored = entries.flatMap(({ efficiency }) => (efficiency === null ? [] : [efficiency]));
  const missedTurns = [
    ...new Set(entries.filter((e) => e.grade === 'missed-win').map((e) => e.turn)),
  ];
  const ready =
    state.riichi || !state.level.riichi
      ? undefined
      : entries.find(
          ({ turn, after }) =>
            after?.distance === 0 &&
            after.count > 0 &&
            turn < state.level.draws[state.deal.seat] &&
            !missedTurns.includes(turn),
        );
  return {
    efficiency: handEfficiency(scored),
    entries,
    missedTurns,
    riichiMissed: ready?.turn ?? null,
  };
}
