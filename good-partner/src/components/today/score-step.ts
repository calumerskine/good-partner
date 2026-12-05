// The score's step on Done (07 §5.4): where the action's dimension was before it, and where it is now. Pure; checked by
// score-step.check.mjs.

/** `start`: the dimension where this run started; `doneInRun`: the run's completions on that dimension, this one
 *  included. Both ends are capped at 100. */
export function stepFor(i: {
  start: number;
  perAction: number;
  doneInRun: number;
}): { from: number; to: number } {
  return {
    from: Math.min(100, i.start + i.perAction * (i.doneInRun - 1)),
    to: Math.min(100, i.start + i.perAction * i.doneInRun),
  };
}
