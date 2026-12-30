/** Where a round comes from: the URL, the remembered level and, in tests, a fixed wall. */
import {
  dealRound,
  fixedDeal,
  isLevelId,
  type Deal,
  type FixedDeal,
  type LevelConfig,
  type LevelId,
} from '../rules';

declare global {
  interface Window {
    /** Set by browser tests before the app loads, so the first hands dealt use chosen tiles. */
    tanyaoTest?: { readonly deals: readonly FixedDeal[] };
  }
}

export interface RoundSpec {
  readonly level: LevelId;
  readonly seed: number;
  /** The moves made so far (`recordMove`), as the address was read. */
  readonly moves?: string;
  /** Counts the hands played since the page loaded. */
  readonly hand: number;
}

const LEVEL_KEY = 'tanyao.level';
const TICKED_KEY = 'tanyao.ticked';
const testHook = () => (typeof window === 'undefined' ? undefined : window.tanyaoTest);

/** The level of that name. Riichi with fu was once a level of its own. */
function levelNamed(value: string | null): LevelId | null {
  const id = value === 'riichi-fu' ? 'riichi' : value;
  return id && isLevelId(id) ? id : null;
}

/*
 * Storage can be missing, refused or full. What could not be written is kept here until the
 * page is closed, and counts over what is stored. Ticks are kept one change at a time, so
 * that those made in another tab still show.
 */
let unsavedLevel: LevelId | null = null;
const unsavedTicks = new Map<string, boolean>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Whether it was stored. */
function write(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const lastLevel = (): LevelId | null => unsavedLevel ?? levelNamed(read(LEVEL_KEY));
export function rememberLevel(level: LevelId): void {
  unsavedLevel = write(LEVEL_KEY, level) ? null : level;
}

/** The ids of the stops on the road that the player has ticked. */
export function tickedStops(): Set<string> {
  // Unticking the only one leaves an empty string, which is no stop.
  const stops = new Set(read(TICKED_KEY)?.split(',').filter(Boolean));
  for (const [id, ticked] of unsavedTicks) {
    if (ticked) stops.add(id);
    else stops.delete(id);
  }
  return stops;
}
export function rememberTick(id: string, ticked: boolean): void {
  unsavedTicks.set(id, ticked);
  if (write(TICKED_KEY, [...tickedStops()].join())) unsavedTicks.clear();
}

/** Marks the history entry of a page opened from the road: the road is one step back. */
export const FROM_ROAD = { fromRoad: true };
export const openedFromRoad = () => window.history.state?.fromRoad === true;

export const newSeed = () => Math.floor(Math.random() * 1_000_000);

/** The round named by `/?level=baby&seed=123&moves=d`, if it names a level. */
export function roundFromUrl({
  pathname,
  search,
}: {
  pathname: string;
  search: string;
}): Pick<RoundSpec, 'level' | 'seed' | 'moves'> | null {
  if (pathname !== '/') return null;
  const params = new URLSearchParams(search);
  const level = levelNamed(params.get('level'));
  if (!level) return null;
  // Only a seed that is written back as the same number names a hand.
  const seed = Number(params.get('seed') || NaN);
  if (!Number.isSafeInteger(seed)) return { level, seed: newSeed(), moves: '' };
  // Moves made in a hand that is not named belong to none.
  return { level, seed, moves: params.get('moves') ?? '' };
}

export const urlFor = ({ level, seed, moves }: RoundSpec) =>
  // A damaged record may hold anything, but only a good one is ever written.
  `/?level=${level}&seed=${seed}${moves ? `&moves=${moves}` : ''}`;

export function dealFor(level: LevelConfig, spec: RoundSpec): Deal {
  const fixed = testHook()?.deals;
  const wanted = fixed?.[Math.min(spec.hand, fixed.length - 1)];
  return wanted ? fixedDeal(level, wanted) : dealRound(level, spec.seed);
}
