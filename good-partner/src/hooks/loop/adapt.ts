// The adapters between the database's instants and rows and the rules' wall-clock times and shapes (06 §5.2).
// Pure: imports `@/` only as types and F2's modules by relative path. Checked by adapt.check.mjs and
// adapt-zone.check.mjs.
import type { Clock, DayKey, DimensionId, Instant, WallMs } from "@/types/domain";
import type { DayRow, LoopAction, LoopRun, ProgramShape, Settings } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import type { Program } from "@/utils/sanity/types/program";
import type { CompletionRow, DayRowDb, ProfileRow, RunRow } from "@/utils/supabase/api/rows";
import { fromWall, keyOf, msOfKey, toWall } from "../../utils/loop/time.ts";

const NOON = 12 * 60 * 60 * 1000;

/** A stored instant as the device's wall clock reads it. */
export function instantToWall(i: Instant): WallMs {
  return toWall(new Date(i));
}

/** A wall-clock time as the instant to store. A time in a spring-forward gap moves on an hour; an ambiguous one
 *  takes the earlier instant (F2's `fromWall`). */
export function wallToInstant(ms: WallMs): Instant {
  return fromWall(ms).toISOString();
}

/**
 * A day key crosses a timestamp column as its noon in UTC, read back as UTC, so every zone reads the same date
 * (final review M2: the old form, local noon, read as the day before or after more than 12 hours away).
 */
export function stampForKey(key: DayKey): Instant {
  return new Date(msOfKey(key) + NOON).toISOString();
}

/**
 * The calendar date a stamp was written for. A stamp at exactly noon UTC is the current form, read as UTC. Any other
 * instant is a row written in the old form (the writer's local noon) and is read as before, on this device's wall
 * clock; an old row written at UTC itself is noon UTC and reads the same either way.
 */
export function keyOfStamp(i: Instant | null): DayKey | null {
  if (!i) return null;
  const d = new Date(i);
  const utcNoon = d.getTime() % (24 * 60 * 60 * 1000) === NOON;
  return utcNoon ? d.toISOString().slice(0, 10) : keyOf(instantToWall(i));
}

/** The rules' settings from the profile, or the copy's defaults before there is one. */
export function toSettings(p: ProfileRow | null, d: { morning: Clock; evening: Clock }): Settings {
  if (!p) return { morning: d.morning, evening: d.evening, morningChangedOn: null };
  return { morning: p.morningTime, evening: p.eveningTime, morningChangedOn: p.morningTimeChangedOn };
}

/** A run as the rules read it: its own completions, in slot order, and each slot's action from the library. An id
 *  the CMS no longer holds keeps its slot as a placeholder (easy, reaction) with the dimension of that slot's
 *  completion, else the program's primary. */
export function toLoopRun(
  run: RunRow,
  completions: CompletionRow[],
  actions: Record<string, Action>,
  primary: DimensionId,
): LoopRun {
  const own = completions.filter((c) => c.runId === run.id).sort((a, b) => a.slot - b.slot);
  const sequence: LoopAction[] = run.sequence.map((id, i) => {
    const a = actions[id];
    if (a) return { id, intensity: a.intensity, feedbackType: a.feedbackType, dimension: a.dimension };
    const done = own.find((c) => c.slot === i + 1);
    return { id, intensity: "easy", feedbackType: "reaction", dimension: done?.dimension ?? primary };
  });
  return {
    programId: run.programId,
    enrolledOn: run.enrolledOn,
    sequence,
    completions: own.map((c) => ({ slot: c.slot, dayKey: c.dayKey, dimension: c.dimension })),
  };
}

/** Day rows by day key, their instants as wall times. */
export function toDayRows(rows: DayRowDb[]): Record<DayKey, DayRow> {
  const out: Record<DayKey, DayRow> = {};
  for (const r of rows) {
    out[r.dayKey] = {
      state: r.state,
      remindAt: r.remindAt === null ? null : instantToWall(r.remindAt),
      onItAt: r.onItAt === null ? null : instantToWall(r.onItAt),
      oneMore: r.oneMore,
    };
  }
  return out;
}

/** The one `Program` to `ProgramShape` adapter (Rulings §0.4). */
export function toShape(p: Program): ProgramShape {
  return {
    id: p.programId,
    primary: p.primaryDimension,
    supporting: p.supportingDimension,
    eligibility: p.eligibilityCriteria,
    minCompleted: p.minCompletedPrograms,
    reason: p.reasonInDifficulty,
  };
}

/** The run in hand (the active one, else the latest completed) and the completed runs before it, oldest first.
 *  An abandoned run is in neither. `runs` is oldest first, as `fetchRuns` returns them. */
export function pickRun(runs: RunRow[]): { inHand: RunRow | null; history: RunRow[] } {
  const active = runs.filter((r) => r.status === "active");
  const completed = runs.filter((r) => r.status === "completed");
  const inHand = active[active.length - 1] ?? completed[completed.length - 1] ?? null;
  const history = completed.filter((r) => r !== inHand);
  return { inHand, history };
}
