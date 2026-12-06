import { useLayoutEffect, useRef, useState } from "react";
import { INITIAL, step, type Effect, type Event, type State } from "./machine";

type Run = (effect: Effect, dispatch: (e: Event) => void) => void;

/**
 * Holds the machine's state for a screen and runs the effects each event returns through `run` (the latest one).
 * The state is also kept in a ref, so an effect that settles later steps from the state as it is then, never as it
 * was at render. `dispatch` is stable.
 */
export function useAccountMachine(run: Run) {
  const [state, setState] = useState<State>(INITIAL);
  const ref = useRef<State>(INITIAL);
  const runRef = useRef<Run>(run);
  useLayoutEffect(() => {
    runRef.current = run;
  });
  const [dispatch] = useState(() => {
    const send = (e: Event): void => {
      const next = step(ref.current, e);
      ref.current = next.state;
      setState(next.state);
      for (const effect of next.effects) runRef.current(effect, send);
    };
    return send;
  });
  return { state, ref, dispatch };
}
