import { useSyncExternalStore } from "react";

/**
 * When the screen was last touched. The shell wraps the stage in a view whose
 * `onTouchStart` calls `noteTouch()`; `useStillness` restarts its wait on it.
 */
let last = 0;
const listeners = new Set<() => void>();

export function noteTouch(): void {
  last += 1;
  for (const l of listeners) l();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** A count that changes on every touch (not a time: the shell reads no clock here). */
export function useTouchCount(): number {
  return useSyncExternalStore(subscribe, () => last);
}
