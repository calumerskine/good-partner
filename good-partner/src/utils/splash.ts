import { useSyncExternalStore } from "react";

/**
 * Whether the launch splash (`AnimatedSplashOverlay`) has left the screen.
 *
 * Today's arrival starts at the later of its data being ready and the splash
 * being gone (flows/today.md §3.1, T0), so the deal is never consumed under the
 * splash. The overlay marks it once, when its exit finishes; nothing un-marks it.
 */
let gone = false;
const listeners = new Set<() => void>();

export function markSplashGone(): void {
  if (gone) return;
  gone = true;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSplashGone(): boolean {
  return useSyncExternalStore(subscribe, () => gone, () => gone);
}
