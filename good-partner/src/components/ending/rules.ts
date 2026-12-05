// The ending's own rules (14 §5.4): the letter's length and cut (its limit is `letterLimit` in
// utils/loop/paywall.ts), the completion bonus as the moment draws it, the event
// Continue acknowledges, and what the next-program screen draws. Pure: imports `@/` only as types. Checked by
// rules.check.mjs.
import type { DimensionId, Scores } from "@/types/domain";
import type { Program } from "@/utils/sanity/types/program";
import type { MilestoneEvent } from "@/utils/supabase/api/rows";

/** The letter cut to `limit` code points, as `letterOk` counts them (a field's `maxLength` counts UTF-16 units). */
export function cutToLimit(text: string, limit: number): string {
  const points = [...text];
  return points.length > limit ? points.slice(0, limit).join("") : text;
}

/** The letter's length as the counter shows it: code points. */
export function letterLength(text: string): number {
  return [...text].length;
}

type ScoreInput = {
  baseline: Scores;
  completions: { dimension: DimensionId }[];
  steps: { perAction: number; completionBonus: number };
  completedPrimaries: DimensionId[];
};

/**
 * The completion bonus as the moment draws it: the run's primary before and after its bonus. `to` is today's
 * score; `from` is the same with this run's bonus taken out (the last occurrence of `primary` in
 * `completedPrimaries`). `score` is F2's `scores`, passed in so this module imports no value outside its folder.
 */
export function bonusStep(i: ScoreInput & { primary: DimensionId; score: (i: ScoreInput) => Scores }): {
  dimension: DimensionId;
  from: number;
  to: number;
} {
  const base = { baseline: i.baseline, completions: i.completions, steps: i.steps };
  const to = i.score({ ...base, completedPrimaries: i.completedPrimaries })[i.primary];
  const at = i.completedPrimaries.lastIndexOf(i.primary);
  const before = at < 0 ? i.completedPrimaries : [...i.completedPrimaries.slice(0, at), ...i.completedPrimaries.slice(at + 1)];
  const from = i.score({ ...base, completedPrimaries: before })[i.primary];
  return { dimension: i.primary, from, to };
}

/**
 * What the program moment shows. `scene` when everything it draws is there; `waiting` (Continue holds its
 * spinner) only while a query it needs is still pending; otherwise `ground`: the night ground with Continue live,
 * as on an error, so a program gone from the CMS, a missing baseline or scores, or an unknown run never traps the
 * user on a screen with no way on.
 */
export function momentShows(i: {
  loop: "loading" | "error" | "ready";
  programsPending: boolean;
  configPending: boolean;
  run: boolean;
  program: boolean;
  dimensions: boolean;
  baseline: boolean;
  scores: boolean;
}): "scene" | "waiting" | "ground" {
  if (i.loop === "ready" && i.run && i.program && i.dimensions && i.baseline && i.scores) return "scene";
  if (i.loop === "error") return "ground";
  if (i.loop === "loading" || i.programsPending || i.configPending) return "waiting";
  return "ground";
}

/** The event Continue acknowledges: this run's `program_complete`, else null. */
export function programCompleteEvent(pending: MilestoneEvent[], runId: string): string | null {
  return pending.find((e) => e.type === "program_complete" && e.runId === runId)?.id ?? null;
}

/** How many runs this user has had before the next one: the run in hand and every earlier one. */
export function priorRunCount(run: { id: string } | null, history: { id: string }[]): number {
  return (run ? 1 : 0) + history.length;
}

export type Offered = { program: Program; reason: string };

/**
 * What the next-program screen draws from the offer and the pick. No pick (or a pick the offer no longer holds,
 * as after a change of state): the recommended program. A pick: that program, and the sheet lists the rest in
 * the offer's order, the recommended first. Locked rows keep their order and get their labels.
 */
export function nextChoice(i: {
  recommended: Offered | null;
  others: Offered[];
  locked: { program: Program; toGo: number }[];
  pick: number | null;
  lockedLabel: (toGo: number) => string;
}): { shown: Offered | null; rows: Offered[]; locked: { program: Program; label: string }[]; showLink: boolean } {
  const all = i.recommended ? [i.recommended, ...i.others] : [];
  const picked = i.pick === null ? undefined : all.find((o) => o.program.programId === i.pick);
  const shown = picked ?? i.recommended;
  const rows = shown ? all.filter((o) => o !== shown) : [];
  const locked = i.locked.map((l) => ({ program: l.program, label: i.lockedLabel(l.toGo) }));
  return { shown, rows, locked, showLink: rows.length + locked.length > 0 };
}

/** A locked program's line: `one` for one program to go, else `other` with `{count}` filled. */
export function lockedLabel(toGo: number, copy: { one: string; other: string }): string {
  return toGo === 1 ? copy.one : copy.other.split("{count}").join(String(toGo));
}

/** How long a pending start holds Android back and the close (code review 14, N2): the nav's hold on a tap. */
export const START_HOLD_MS = 10_000;

/** Ms the hold has left for a start pending since `since` (0: not held). A start that stalls longer lets back go. */
export function startHoldLeft(since: number | null, now: number): number {
  if (since === null) return 0;
  return Math.max(0, START_HOLD_MS - Math.max(0, now - since));
}

// ── A start that outlives its screen (code review 16, I1 and m3) ──
// The next-program screen unmounts when the camera leaves it, and a stalled start can be left after the hold. The
// start's state lives in a module store; these are its transitions and what the screen on display does with them.

/** How a start ended: its failure line, or the run it began. */
export type StartOutcome = { kind: "failed"; message: string } | { kind: "landed"; runId: string };

/** `since`: pending since then. `from`: the completed run and the user the start was made from. */
export type StartRecord = {
  since: number | null;
  from: { runId: string | null; userId: string | null } | null;
  outcome: StartOutcome | null;
};

export const START_IDLE: StartRecord = { since: null, from: null, outcome: null };

export type StartEvent =
  | { type: "start"; at: number; runId: string | null; userId: string | null }
  | { type: "settle"; outcome: StartOutcome }
  | { type: "taken" };

/** The store's transitions. A second start while one is pending is refused (the same record comes back). */
export function startStep(r: StartRecord, e: StartEvent): StartRecord {
  switch (e.type) {
    case "start":
      if (r.since !== null) return r;
      return { since: e.at, from: { runId: e.runId, userId: e.userId }, outcome: null };
    case "settle":
      if (r.since === null) return r;
      return { since: null, from: r.from, outcome: e.outcome };
    case "taken":
      return r.outcome === null ? r : { ...r, outcome: null };
  }
}

/**
 * What a next-program screen does with the store (code review 16, I1, m3; re-review C1, m5). Away (`active` false):
 * nothing, the outcome waits for a screen. Another user's outcome is dropped. A loop that is not `ready` (loading,
 * or an error) is never a reason to drop:
 * - a failure waits for it, then is shown while the loop is on the run it was tried from, and dropped on any other;
 * - a landing goes to Today at once (right after the runs refetch, the new run's days and swaps are still loading
 *   and the loop reads `loading` with no run). It is dropped only when the loop is ready on a third run, or on the new
 *   run already completed (a later program's end), so nothing pans away from a later ending.
 */
export function startReaction(
  r: StartRecord,
  at: { active: boolean; userId: string | null; ready: boolean; run: { id: string; status: string } | null },
): { kind: "none" } | { kind: "fail"; message: string } | { kind: "today" } | { kind: "drop" } {
  const o = r.outcome;
  if (o === null || !at.active) return { kind: "none" };
  if (r.from === null || r.from.userId !== at.userId) return { kind: "drop" };
  const run = at.ready ? at.run : null;
  if (o.kind === "failed") {
    if (!at.ready) return { kind: "none" };
    return run !== null && run.id === r.from.runId ? { kind: "fail", message: o.message } : { kind: "drop" };
  }
  if (run === null || run.id === r.from.runId) return { kind: "today" };
  return run.id === o.runId && run.status !== "completed" ? { kind: "today" } : { kind: "drop" };
}
