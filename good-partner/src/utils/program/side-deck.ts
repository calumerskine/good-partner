// Pure: `side-deck.check.mjs` loads this in plain Node.
import type { LibraryAction } from "@/utils/sanity/types/library";
import { fits, type LivingSituation } from "./assign-swaps.ts";
import { isTodaysActionDone } from "./done-today.ts";

/** Draws a day at most (spec §6.5): the last one offers "Not today". */
export const SIDE_DECK_DRAWS = 3;

export type RelationshipState = "thriving" | "drifting" | "strained";

/** The side deck's day, as stored at `extra:<userId>:<day>`. */
export type SideDeckState = {
  /** Cards drawn today, put back or not. */
  draws: number;
  /** "Did it" landed on the card in hand. */
  done: boolean;
  /** The card on the table (its action id), or null. */
  current: string | null;
};

export type SideDeckEvent = "draw" | "putBack" | "notToday" | "done";

export const EMPTY_SIDE_DECK: SideDeckState = { draws: 0, done: false, current: null };

/** A date as `YYYY-MM-DD` on the device's calendar. */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * The day an extra belongs to: the same day `isTodaysActionDone` keeps. While
 * the last keep still counts as today — the same calendar day, or inside the
 * 4-hour grace — it is that keep's date, so an extra drawn at 00:30 after a
 * 23:50 keep belongs to the day before, with the kept card above it. Else it
 * is today's date.
 */
export function extrasDay(now: Date, lastCompletedAt: string | null): string {
  if (lastCompletedAt && isTodaysActionDone(lastCompletedAt, now)) {
    return localDay(new Date(lastCompletedAt));
  }
  return localDay(now);
}

/**
 * The side deck's cards (spec §6.5): every library action whose
 * living-situation and relationship-state tags fit the profile, minus the
 * current program's days (`action-` prefix or not). A null living situation or
 * state is no filter on it. Sorted by id, so the library's order never changes
 * the day's shuffle.
 */
export function sideDeckPool(
  library: Pick<LibraryAction, "id" | "livingSituationTags" | "relationshipStateTags">[],
  profile: { livingSituation: LivingSituation | null; relationshipState: RelationshipState | null },
  programActionIds: string[],
): string[] {
  const own = new Set(programActionIds.map((id) => id.replace(/^action-/, "")));
  const { livingSituation, relationshipState } = profile;
  return library
    .filter(
      (a) =>
        !own.has(a.id) &&
        (livingSituation === null || fits(a, livingSituation)) &&
        (relationshipState === null ||
          a.relationshipStateTags.includes("all") ||
          a.relationshipStateTags.includes(relationshipState)),
    )
    .map((a) => a.id)
    .sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
}

/** A 32-bit FNV-1a hash of the seed. */
function hash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded generator, 0 ≤ n < 1. */
function generator(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The day's order (spec §6.5): a Fisher–Yates shuffle seeded by `seed` (the
 * user and the day), so the same day always deals the same cards in the same
 * order. A new array; `ids` is left alone.
 */
export function seededOrder(ids: string[], seed: string): string[] {
  const out = [...ids];
  const next = generator(hash(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How many draws the day has: three, or fewer from a thin pool. */
const limit = (order: readonly string[]) => Math.min(SIDE_DECK_DRAWS, order.length);

/**
 * One step of the day's side deck. Anything that doesn't apply returns the
 * same state (so a double press is a no-op):
 * - `draw`: the next card in `order`, while no card is out, nothing is done and
 *   draws are left;
 * - `putBack`: a card out, not done, and not the last draw;
 * - `notToday`: the last draw's card, not done;
 * - `done`: the card out, once.
 */
export function sideDeckStep(
  state: SideDeckState,
  event: SideDeckEvent,
  order: readonly string[],
): SideDeckState {
  const last = state.draws >= limit(order);
  switch (event) {
    case "draw": {
      const next = order[state.draws];
      if (state.done || state.current !== null || last || next === undefined) return state;
      return { draws: state.draws + 1, done: false, current: next };
    }
    case "putBack":
      if (state.done || state.current === null || last) return state;
      return { ...state, current: null };
    case "notToday":
      if (state.done || state.current === null || !last) return state;
      return { ...state, current: null };
    case "done":
      if (state.done || state.current === null) return state;
      return { ...state, done: true };
  }
}

/**
 * What the block shows: the stack (with `remaining` cards on it), the card in
 * hand (`last`: its text button is "Not today", not "Put it back"), or the
 * deck done for today ("That's the deck for today.").
 */
export function sideDeckView(
  state: SideDeckState,
  order: readonly string[],
): { kind: "stack" | "card" | "empty"; last: boolean; remaining: number } {
  const n = limit(order);
  const last = state.draws >= n;
  const remaining = Math.max(0, n - state.draws);
  if (state.current !== null) return { kind: "card", last, remaining };
  return { kind: last ? "empty" : "stack", last, remaining };
}

/** Where the day's side deck is kept on the device (`expo-sqlite/kv-store`). */
export function sideDeckKey(userId: string, day: string): string {
  return `extra:${userId}:${day}`;
}

/** A stored day, or a fresh deck for anything unreadable. Draws are capped. */
export function parseSideDeck(raw: string | null): SideDeckState {
  if (!raw) return EMPTY_SIDE_DECK;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return EMPTY_SIDE_DECK;
    const { draws, done, current } = v as Record<string, unknown>;
    if (typeof draws !== "number" || !Number.isInteger(draws) || draws < 0) return EMPTY_SIDE_DECK;
    if (typeof done !== "boolean") return EMPTY_SIDE_DECK;
    if (current !== null && typeof current !== "string") return EMPTY_SIDE_DECK;
    return { draws: Math.min(draws, SIDE_DECK_DRAWS), done, current };
  } catch {
    return EMPTY_SIDE_DECK;
  }
}

/**
 * Whether the done state draws the side deck (spec §6.5, Review Focus 3). It
 * is optional, so anything missing leaves it out rather than showing an error:
 * a day not kept, the library not loaded (pending, offline or failed), an
 * empty pool, or the action the block shows — the next card on the stack, or
 * the card in hand — not read yet. The deck done for today needs no card.
 */
export function sideDeckShown(i: {
  kept: boolean;
  libraryLoaded: boolean;
  poolSize: number;
  view: "stack" | "card" | "empty";
  cardReady: boolean;
}): boolean {
  return i.kept && i.libraryLoaded && i.poolSize > 0 && (i.view === "empty" || i.cardReady);
}

/**
 * The day's state with the extra the server holds for it (another device, a
 * reinstall, or this device before its own store caught up): that card, done.
 * The server wins; the same state back when it already agrees.
 */
export function withServerExtra(state: SideDeckState, actionId: string | null): SideDeckState {
  if (actionId === null) return state;
  if (state.done && state.current === actionId) return state;
  return { draws: Math.max(state.draws, 1), done: true, current: actionId };
}
