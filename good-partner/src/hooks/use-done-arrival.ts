import { useEffect, useState } from "react";
import {
  settleDoneArrival,
  stepDoneArrival,
  type DoneArrivalInput,
  type DoneArrivalState,
} from "@/utils/program/done-arrival";

/**
 * The done state's arrival clock (spec §6.3). `wait` from the moment a
 * celebration has the table, `play` at T0 — the first moment after it that
 * Today is visible and uncovered — and `rest` otherwise: a cold launch, a
 * re-open, a tab return, Today left before T0, or a new day-number.
 *
 * A render-phase latch (`stepDoneArrival`), so the done state mounts already
 * knowing its cue: on an ordinary day's Continue it mounts playing. `play`
 * decays to `rest` `settleMs` after T0 (the last beat landed) or on `settle()`
 * (a touch-down, which lands every beat), so nothing mounted later rises.
 */
export function useDoneArrival(
  input: DoneArrivalInput,
  settleMs: number,
): { state: DoneArrivalState; settle: () => void } {
  const [state, setState] = useState<DoneArrivalState>(() => ({
    day: input.day,
    cue: input.celebrating ? "wait" : "rest",
    played: [],
  }));
  const next = stepDoneArrival(state, input);
  if (next !== state) setState(next);
  const playing = next.cue === "play";
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setState(settleDoneArrival), settleMs);
    return () => clearTimeout(timer);
  }, [playing, settleMs]);
  return { state: next, settle: () => setState(settleDoneArrival) };
}
