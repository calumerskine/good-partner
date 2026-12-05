import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

function subscribe(fn: () => void) {
  const sub = AppState.addEventListener("change", fn);
  return () => sub.remove();
}

/** True while the app is in the foreground (`AppState` is `active`). */
export function useAppActive(): boolean {
  return useSyncExternalStore(subscribe, () => AppState.currentState === "active");
}
