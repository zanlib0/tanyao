/** Where a round comes from: the URL, the remembered level and, in tests, a fixed wall. */
import {
  dealRound,
  fixedDeal,
  getLevel,
  isLevelId,
  type Deal,
  type FixedDeal,
  type LevelConfig,
  type LevelId,
} from '../rules';

declare global {
  interface Window {
    /**
     * Set by browser tests before the app loads, so the first hands dealt use
     * chosen tiles. It may name an unfinished level, to check layouts.
     */
    tanyaoTest?: { readonly level?: LevelId; readonly deals: readonly FixedDeal[] };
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

/** Storage can be missing or refused, and the trainer works without it. */
export function lastLevel(): LevelId | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && isLevelId(value) ? value : null;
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

/** The round named by `?level=baby&seed=123`, if it names one that can be played. */
export function roundFromUrl(search: string): Pick<RoundSpec, 'level' | 'seed'> | null {
  const params = new URLSearchParams(search);
  const level = params.get('level');
  if (!level || !isLevelId(level)) return null;
  if (!getLevel(level).available && testHook()?.level !== level) return null;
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
