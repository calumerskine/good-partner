import { useEffect, useState, useSyncExternalStore } from "react";
import { Keyboard } from "react-native";
import { useModalOpen } from "@/components/stage/stage";
import { useTouchCount } from "./touch";

function subscribeKeyboard(fn: () => void) {
  const shown = Keyboard.addListener("keyboardDidShow", fn);
  const hidden = Keyboard.addListener("keyboardDidHide", fn);
  return () => {
    shown.remove();
    hidden.remove();
  };
}

/**
 * True once `ms` has passed with nothing touching the screen, counted from the
 * latest of: `armed` turning true, the last touch, the last sheet closing, the
 * keyboard hiding. False while `armed` is false, while any sheet or full screen
 * is up (`useModalOpen`), and while the keyboard is up. One timeout, cleared on
 * every restart. Call it inside the stage, where `useModalOpen` resolves.
 */
export function useStillness(ms: number, armed: boolean): boolean {
  const touches = useTouchCount();
  const modalOpen = useModalOpen();
  const keyboardUp = useSyncExternalStore(subscribeKeyboard, () => Keyboard.isVisible());
  const blocked = !armed || modalOpen || keyboardUp;
  // Each restart is a new wait: a touch, or the block lifting (armed, a sheet closed, the keyboard hidden).
  const [wasBlocked, setWasBlocked] = useState(blocked);
  const [lifts, setLifts] = useState(0);
  if (wasBlocked !== blocked) {
    setWasBlocked(blocked);
    if (!blocked) setLifts(lifts + 1);
  }
  const wait = blocked ? null : `${touches}:${lifts}:${ms}`;
  const [stillFor, setStillFor] = useState<string | null>(null);
  useEffect(() => {
    if (wait === null) return;
    const timer = setTimeout(() => setStillFor(wait), ms);
    return () => clearTimeout(timer);
  }, [wait, ms]);
  return wait !== null && stillFor === wait;
}
