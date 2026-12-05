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
