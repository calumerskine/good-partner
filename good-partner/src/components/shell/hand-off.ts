import { useSyncExternalStore } from "react";

/**
 * The hand-off from onboarding to home (06 §4.1). `useCompleteOnboarding`
 * holds the scene in onboarding while it writes (a run exists before the
 * user has left the account step); the onboarding scene's `onComplete()`
 * releases it, or it releases itself `HAND_OFF_RELEASE_MS` after the write
 * resolved. Each release is counted, and the shell sets `fresh` on the same
 * render the hold goes. A release with nothing held (a user who was never
 * held, a late `onComplete()`) is ignored.
 */
export const HAND_OFF_RELEASE_MS = 2000;

type State = { held: boolean; releases: number };

let state: State = { held: false, releases: 0 };
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  for (const l of listeners) l();
}

function clearTimer() {
  if (timer !== null) clearTimeout(timer);
  timer = null;
}

export function beginHandOff(): void {
  clearTimer();
  if (!state.held) set({ ...state, held: true });
}

export function failHandOff(): void {
  clearTimer();
  if (state.held) set({ ...state, held: false });
}

/** The write resolved: the hold goes by itself if `onComplete()` does not come first. */
export function settleHandOff(): void {
  if (!state.held) return;
  clearTimer();
  timer = setTimeout(releaseHandOff, HAND_OFF_RELEASE_MS);
}

/** `onComplete()`: the user has left onboarding. */
export function releaseHandOff(): void {
  clearTimer();
  if (!state.held) return;
  set({ held: false, releases: state.releases + 1 });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useHandOff(): State {
  return useSyncExternalStore(subscribe, () => state);
}
