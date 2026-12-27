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

/** The basics page leads to a level: none when opened from the picker. */
export type PageSpec =
  | { readonly name: 'basics'; readonly next: LevelId | null }
  | { readonly name: 'drill' }
  | { readonly name: 'fu' };

/** A page has a history entry at the picker's address, so it survives a reload. */
export const pageFromHistory = (): PageSpec | null => window.history.state?.page ?? null;

export const newSeed = () => Math.floor(Math.random() * 1_000_000);

/** The round named by `?level=baby&seed=123`, if it names a level. */
export function roundFromUrl(search: string): Pick<RoundSpec, 'level' | 'seed'> | null {
  const params = new URLSearchParams(search);
  const level = levelNamed(params.get('level'));
  if (!level) return null;
  const seed = Number(params.get('seed') ?? NaN);
  return { level, seed: Number.isInteger(seed) ? seed : newSeed() };
}

export function urlFor(spec: RoundSpec | null): string {
  const path = window.location.pathname;
  return spec ? `${path}?level=${spec.level}&seed=${spec.seed}` : path;
}

export function dealFor(level: LevelConfig, spec: RoundSpec): Deal {
  const fixed = testHook()?.deals;
  const wanted = fixed?.[Math.min(spec.hand, fixed.length - 1)];
  return wanted ? fixedDeal(level, wanted) : dealRound(level, spec.seed);
}
