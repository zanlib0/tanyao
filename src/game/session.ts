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
const BASICS_KEY = 'tanyao.basics';
const testHook = () => (typeof window === 'undefined' ? undefined : window.tanyaoTest);

/** The level of that name. Riichi with fu was once a level of its own. */
function levelNamed(value: string | null): LevelId | null {
  const id = value === 'riichi-fu' ? 'riichi' : value;
  return id && isLevelId(id) ? id : null;
}

/** Storage can be missing or refused. Then things are remembered until the page is closed. */
const unstored = new Map<string, string>();

function recall(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? unstored.get(key) ?? null;
  } catch {
    return unstored.get(key) ?? null;
  }
}

function remember(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    unstored.set(key, value);
  }
}

export const lastLevel = (): LevelId | null => levelNamed(recall(LEVEL_KEY));
export const rememberLevel = (level: LevelId) => remember(LEVEL_KEY, level);

export const rememberBasics = () => remember(BASICS_KEY, 'seen');
/** Neither the basics page nor a hand has been seen here before. */
export const isNewPlayer = () => lastLevel() === null && recall(BASICS_KEY) === null;

/** The pages beside the picker and the table. */
export type PageName = 'basics' | 'drill' | 'fu';

/** Marks the history entry of a page opened from the picker: the picker is one step back. */
export const FROM_PICKER = { fromPicker: true };
export const openedFromPicker = () => window.history.state?.fromPicker === true;

/** The basics page leads to the level in its address: none when opened from the picker. */
export const basicsAddress = (next: LevelId | null) => (next ? `/basics?level=${next}` : '/basics');
export const nextAfterBasics = (search: string) => levelNamed(new URLSearchParams(search).get('level'));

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
