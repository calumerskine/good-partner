// The wizard's history (spec §8 #3, onboarding flow §8.2). Advance pushes, back pops, and back
// never lands on an account step once signed in — its effect would re-run sign-in sync — nor on
// a step before the first one a session sees.
//
// The trail holds step ids, not indices. The flattened list depends on the session (a signed-in
// user skips the preamble), so signing in on the account step shortens the list under the
// wizard's feet: an index would then point one step on, and Continue would skip the trial. An id
// stays put.
//
// Pure, with no `@/` imports: `wizard-trail.check.mjs` loads it in plain Node.

/** What the trail needs to know about each flattened step. */
export type TrailStep = { id: string; type: string };

type Rules = { minStep: number; hasSession: boolean };

function lands(i: number, steps: readonly TrailStep[], { minStep, hasSession }: Rules) {
  return i >= minStep && !(hasSession && steps[i]?.type === "accountCreationStep");
}

/**
 * The trail after advancing to `id`. Idempotent: a second advance to the step
 * already on top (a double press, a timer and a press) does not stack it.
 */
export function pushTrail(trail: readonly string[], id: string): string[] {
  return trail[trail.length - 1] === id ? [...trail] : [...trail, id];
}

/**
 * Where an advance from `from` lands: the next step back could also land on, past any of
 * the `skip` types (the overview, when "Choose this program" commits). Signed in, that steps
 * over the account step: landing on it would start its sign-in pass-through mid-move, a second
 * move over the first. `steps.length` when nothing is left — the flow is complete.
 */
export function nextLanding(
  from: number,
  steps: readonly TrailStep[],
  rules: Rules,
  skip: readonly string[] = [],
): number {
  let next = from + 1;
  while (next < steps.length && (!lands(next, steps, rules) || skip.includes(steps[next].type))) {
    next++;
  }
  return Math.min(next, steps.length);
}

/** Where the wizard is: the index of the trail's last step, or -1 if it is no longer in the list. */
export function trailTop(trail: readonly string[], steps: readonly TrailStep[]): number {
  const top = trail[trail.length - 1];
  return top === undefined ? -1 : steps.findIndex((s) => s.id === top);
}

/**
 * The trail after a back press, or `null` when there is nowhere to go back to (so the step
 * shows no back icon). Entries that can no longer be landed on are dropped on the way.
 */
export function backTrail(
  trail: readonly string[],
  steps: readonly TrailStep[],
  rules: Rules,
): string[] | null {
  const next = trail.slice(0, -1);
  while (next.length > 0) {
    const i = steps.findIndex((s) => s.id === next[next.length - 1]);
    if (i >= 0 && lands(i, steps, rules)) return next;
    next.pop();
  }
  return null;
}

/**
 * A trail for a session resumed at `index`: every step before it that back could land on, in
 * order. The real path is not saved, so the straight line is the best guess.
 */
export function hydrateTrail(index: number, steps: readonly TrailStep[], rules: Rules): string[] {
  const trail: string[] = [];
  for (let i = rules.minStep; i < index; i++) {
    if (lands(i, steps, rules)) trail.push(steps[i].id);
  }
  const top = steps[index];
  if (top) trail.push(top.id);
  return trail;
}
