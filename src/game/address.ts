/**
 * The current history entry, as a hand goes on. Browsers limit how often it may
 * be written (Safari to 100 times in 30 seconds, pushes included, after which it
 * throws), so in a long burst a write has to wait. What waits is kept in session
 * storage, under an id the entry carries, so that a reload or a return to the
 * entry finds it. The entry is behind for exactly as long as something is kept.
 */

const PERIOD_MS = 30_000;
/** Writes in a period before one that only rearranges tiles has to wait. */
const ORDER_AT_ONCE = 60;
/** And before a move has to, which leaves moves room whatever the order does. */
const MOVES_AT_ONCE = 90;

export interface Entry {
  readonly pathname: string;
  readonly search: string;
  readonly state: Record<string, unknown> | null;
}

let written: number[] = [];
let timer: number | undefined;

const newId = () => Math.random().toString(36).slice(2);
const keyOf = (id: unknown) => `tanyao.entry.${String(id)}`;
const addressOf = ({ pathname, search }: { pathname: string; search: string }) => pathname + search;

function kept(id: unknown): Entry | null {
  try {
    return JSON.parse(window.sessionStorage.getItem(keyOf(id)) ?? 'null') as Entry | null;
  } catch {
    return null;
  }
}

/** The current entry as it should be, whether or not it has been written yet. */
export function readEntry(): Entry {
  const state = window.history.state as Entry['state'];
  const { pathname, search } = window.location;
  return (state?.entry ? kept(state.entry) : null) ?? { pathname, search, state };
}

function write(entry: Entry) {
  written.push(Date.now());
  try {
    window.history.replaceState(entry.state, '', addressOf(entry));
    window.sessionStorage.removeItem(keyOf(entry.state?.entry));
  } catch {
    // Refused: what is kept stands until a later write.
  }
}

/** Sets the address, and adds to what the entry remembers. */
export function replaceEntry(address: string, data: object) {
  window.clearTimeout(timer);
  const own: unknown = window.history.state?.entry;
  const id = own ?? newId();
  const { pathname, search } = new URL(address, window.location.origin);
  const entry = { pathname, search, state: { ...readEntry().state, ...data, entry: id } };
  try {
    window.sessionStorage.setItem(keyOf(id), JSON.stringify(entry));
  } catch {
    // Without storage, a write still waiting is lost on leaving.
  }

  const now = Date.now();
  written = written.filter((at) => now - at < PERIOD_MS);
  const limit = address === addressOf(window.location) ? ORDER_AT_ONCE : MOVES_AT_ONCE;
  // An entry with no id yet must get one, or what is kept could not be found.
  if (!own || written.length < limit) {
    write(entry);
    return;
  }
  timer = window.setTimeout(
    () => {
      // Not onto another entry, if the player has moved on.
      if (window.history.state?.entry === id) write(entry);
    },
    written.at(-limit)! + PERIOD_MS - now,
  );
}

/** A new entry at the current address, remembering what this one does and `data`. */
export function pushEntry(data: object) {
  const entry = readEntry();
  written.push(Date.now());
  try {
    window.history.pushState({ ...entry.state, ...data, entry: newId() }, '', addressOf(entry));
  } catch {
    // Refused: the page goes on without the entry.
  }
}
