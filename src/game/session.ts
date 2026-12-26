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

const STORAGE_KEY = 'tanyao.level';
const testHook = () => (typeof window === 'undefined' ? undefined : window.tanyaoTest);

/** The level of that name. Riichi with fu was once a level of its own. */
function levelNamed(value: string | null): LevelId | null {
  const id = value === 'riichi-fu' ? 'riichi' : value;
  return id && isLevelId(id) ? id : null;
}

/** Storage can be missing or refused, and the trainer works without it. */
export function lastLevel(): LevelId | null {
  try {
    return levelNamed(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function rememberLevel(level: LevelId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // Not remembered, which is fine.
  }
}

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
