import { useState } from "react";
import {
  stepDoneArrival,
  type DoneArrivalInput,
  type DoneCue,
} from "@/utils/program/done-arrival";

/**
 * The done state's arrival clock (spec §6.3). `wait` from the moment a
 * celebration has the table, `play` at T0 — the first moment after it that
 * Today is visible and uncovered — and `rest` otherwise: a cold launch, a
 * re-open, a tab return, Today left before T0, or a new day-number.
 *
 * A render-phase latch (`stepDoneArrival`), so the done state mounts already
 * knowing its cue: on an ordinary day's Continue it mounts playing.
 */
export function useDoneArrival(input: DoneArrivalInput): DoneCue {
  const [state, setState] = useState(() => ({
    day: input.day,
    cue: (input.celebrating ? "wait" : "rest") as DoneCue,
  }));
  const next = stepDoneArrival(state, input);
  if (next !== state) setState(next);
  return next.cue;
}
