import { useSyncExternalStore } from "react";
import { setDevOffset } from "./clock";
import { getItem, setItem } from "./kv";

/**
 * Dev builds only: the entitlement override and the clock offset, a module
 * store mirrored to the device so they survive a reload. This is how the
 * locked states are reached with no RevenueCat key (A §12 row 12).
 * `oneShot` holds the run in hand's program; `lapsed` is nothing held, ever
 * purchased.
 */
export type DevEntitlements = "store" | "free" | "oneShot" | "premium" | "lapsed" | "loading";
export type DevOverrides = { entitlements: DevEntitlements; clockOffsetMs: number };

const KEY = "gp:dev:overrides";
const NONE: DevOverrides = { entitlements: "store", clockOffsetMs: 0 };

function load(): DevOverrides {
  if (!__DEV__) return NONE;
  try {
    const raw = getItem(KEY);
    const v = raw ? (JSON.parse(raw) as Partial<DevOverrides>) : {};
    return {
      entitlements: v.entitlements ?? "store",
      clockOffsetMs: typeof v.clockOffsetMs === "number" ? v.clockOffsetMs : 0,
    };
  } catch {
    return NONE;
  }
}

let state: DevOverrides = load();
if (state.clockOffsetMs !== 0) setDevOffset(state.clockOffsetMs);
const listeners = new Set<() => void>();

function write(next: DevOverrides) {
  state = next;
  setItem(KEY, JSON.stringify(next));
  for (const l of listeners) l();
}

export function getDevOverrides(): DevOverrides {
  return state;
}

export function setDevEntitlements(entitlements: DevEntitlements): void {
  write({ ...state, entitlements });
}

/** Moves the app's clock: `nowDate()` reads the real time plus this. */
export function setDevClockOffset(ms: number): void {
  write({ ...state, clockOffsetMs: ms });
  setDevOffset(ms);
}

export function subscribeDevOverrides(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useDevOverrides(): DevOverrides {
  return useSyncExternalStore(subscribeDevOverrides, getDevOverrides);
}
