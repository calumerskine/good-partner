// The one derived picture of the user (06 §4.9, §5.3), from the query data, the clock and the entitlements.
// Pure: `useLoop` and `readLoop` both call it. Checked by derive-loop.check.mjs.
import type { Clock, DayKey, DimensionId, Scores, WallMs } from "@/types/domain";
import type { Access, DayRow, Entitlements, LoopCompletion, Position, Settings, TodayView } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import type { ScoreSteps } from "@/utils/sanity/types/app-config";
import type { Program } from "@/utils/sanity/types/program";
import type { CompletionRow, DayRowDb, ProfileRow, RunRow, SwapRow } from "@/utils/supabase/api/rows";
import { resolveAccess } from "../../utils/loop/access.ts";
import { dayKey } from "../../utils/loop/day-key.ts";
import { position } from "../../utils/loop/position.ts";
import { scores as scoresOf } from "../../utils/loop/scores.ts";
import { today } from "../../utils/loop/today.ts";
import { pickRun, toDayRows, toLoopRun, toSettings } from "./adapt.ts";

/** A run with its own completions, in slot order, and its swaps (`[]` on a history run). */
export type Run = RunRow & { completions: CompletionRow[]; swaps: SwapRow[] };

export type Loop = {
  status: "loading" | "error" | "ready";
  /** Re-read at the morning boundary and on foreground. */
  now: WallMs;
  key: DayKey;
  /** The run in hand: the active one, else the latest completed. */
  run: Run | null;
  /** Earlier completed runs, oldest first. */
  history: Run[];
  /** Today's; Waiting when there is none. */
  row: DayRow;
  view: TodayView;
  position: Position | null;
  program: Program | null;
  /** The run's sequence, read live from the CMS by id; null for an id the CMS lacks. */
  action(slot: number): Action | null;
  scores: Scores | null;
  baseline: Scores | null;
  /** Where this run started: the scores before its first completion. */
  startScores: Scores | null;
  entitlements: Entitlements;
  access(slot: number): Access;
  settings: Settings;
  profile: ProfileRow | null;
};

export type LoopInputs = {
  now: WallMs;
  profile: ProfileRow | null;
  runs: RunRow[];
  /** Every run's, in any order. */
  completions: CompletionRow[];
  /** The run in hand's. */
  days: DayRowDb[];
  /** The run in hand's. */
  swaps: SwapRow[];
  programs: Program[];
  actions: Record<string, Action>;
  steps: ScoreSteps;
  weeklyTarget: number;
  defaults: { morning: Clock; evening: Clock };
  entitlements: Entitlements;
};

export const WAITING_ROW: DayRow = { state: "waiting", remindAt: null, onItAt: null, oneMore: false };

const bySlot = (a: CompletionRow, b: CompletionRow) => a.slot - b.slot;
const ownOf = (run: RunRow, all: CompletionRow[]) => all.filter((c) => c.runId === run.id).sort(bySlot);

export function deriveLoop(i: LoopInputs): Omit<Loop, "status"> & { contentError: boolean } {
  const { inHand, history: past } = pickRun(i.runs);
  const settings = toSettings(i.profile, i.defaults);
  const key = dayKey(i.now, settings, inHand?.enrolledOn ?? null);
  const programOf = (id: number) => i.programs.find((p) => p.programId === id) ?? null;
  const program = inHand ? programOf(inHand.programId) : null;

  const run: Run | null = inHand
    ? { ...inHand, completions: ownOf(inHand, i.completions), swaps: i.swaps.filter((s) => s.runId === inHand.id) }
    : null;
  const history: Run[] = past.map((r) => ({ ...r, completions: ownOf(r, i.completions), swaps: [] }));

  const access = (slot: number): Access =>
    inHand ? resolveAccess({ slot, programId: inHand.programId, entitlements: i.entitlements }) : "open";
  const action = (slot: number): Action | null => {
    const id = inHand?.sequence[slot - 1];
    return id === undefined ? null : (i.actions[id] ?? null);
  };

  const contentError = inHand !== null && inHand.sequence.length !== 20;
  const days = toDayRows(inHand ? i.days.filter((d) => d.runId === inHand.id) : []);
  const row = days[key] ?? WAITING_ROW;

  let view: TodayView = { kind: "pending" };
  let pos: Position | null = null;
  if (!contentError) {
    const primary: DimensionId = program?.primaryDimension ?? "presence";
    const loopRun = inHand ? toLoopRun(inHand, i.completions, i.actions, primary) : null;
    view = today({ run: loopRun, days, key, access });
    if (loopRun) {
      const earlier: LoopCompletion[] = history.flatMap((h) =>
        h.completions.map((c) => ({ slot: c.slot, dayKey: c.dayKey, dimension: c.dimension })),
      );
      pos = position({ view, run: loopRun, key, target: i.weeklyTarget, earlier });
    }
  }

  const baseline = i.profile?.baselineScores ?? null;
  const primaryOf = (r: RunRow): DimensionId[] => {
    const p = programOf(r.programId);
    return p ? [p.primaryDimension] : [];
  };
  const scores = baseline
    ? scoresOf({
        baseline,
        completions: i.completions,
        steps: i.steps,
        completedPrimaries: i.runs.filter((r) => r.status === "completed").flatMap(primaryOf),
      })
    : null;
  const startScores = baseline
    ? scoresOf({
        baseline,
        completions: history.flatMap((h) => h.completions),
        steps: i.steps,
        completedPrimaries: past.flatMap(primaryOf),
      })
    : null;

  return {
    now: i.now,
    key,
    run,
    history,
    row,
    view,
    position: pos,
    program,
    action,
    scores,
    baseline,
    startScores,
    entitlements: i.entitlements,
    access,
    settings,
    profile: i.profile,
    contentError,
  };
}
