import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { COPY_FALLBACK, type Copy } from "@/constants/copy";
import type { DayKey, Feedback, SwapReason, WallMs } from "@/types/domain";
import { track } from "@/utils/analytics";
import { bumpClock } from "@/utils/local/clock";
import { beatOf } from "@/utils/loop/beat";
import { celebrationLine } from "@/utils/loop/celebration-line";
import { swapTarget } from "@/utils/loop/swap-target";
import type { LoopAction } from "@/utils/loop/types";
import { actionsQueryKey } from "@/utils/sanity/api/actions";
import { copyQueryKey } from "@/utils/sanity/api/copy";
import { fetchSequences, sequencesQueryKey } from "@/utils/sanity/api/sequences";
import { ContentError } from "@/utils/sanity/normalise";
import { retryUnlessContent } from "@/utils/sanity/retry";
import type { Action } from "@/utils/sanity/types/action";
import {
  completionsQueryKey,
  insertCompletion,
  updateCompletion,
  type CompletionRow,
} from "@/utils/supabase/api/completions";
import { daysQueryKey, upsertDay, type DayRowDb } from "@/utils/supabase/api/days";
import { eventsQueryKey } from "@/utils/supabase/api/event-queue";
import { runsQueryKey } from "@/utils/supabase/api/runs";
import { insertSwap, swapsQueryKey } from "@/utils/supabase/api/swaps";
import { wallToInstant } from "./loop/adapt";
import { LoopError } from "./loop/loop-error";
import { refuseInSandbox, SandboxError, useOverrides, type Overrides } from "./overrides";
import { readLoop } from "./use-loop";

export type DidItResult = {
  completion: CompletionRow;
  line: string;
  milestone: "stage" | "program" | null;
  beat: "full" | "short";
};

export type LoopActions = {
  /** Active; stamps on_it_at. */
  onIt(o?: { remindAt?: WallMs | null }): Promise<void>;
  remind(remindAt: WallMs | null): Promise<void>;
  /** Closed. */
  notToday(by?: "user" | "notification"): Promise<void>;
  /** Never optimistic; picks and stores the line. */
  didIt(): Promise<DidItResult>;
  saveFeedback(completionId: string, feedback: Feedback | null): Promise<void>;
  saveNote(completionId: string, note: string | null): Promise<void>;
  /** one_more set, state back to waiting. */
  oneMore(): Promise<void>;
  /** `left` is the swaps left after this one. */
  swap(reason: SwapReason | null): Promise<{ replacement: Action; left: number }>;
};

/** One call of each action at a time: a second call while one runs gets the running promise. */
const inFlight = new Map<string, Promise<unknown>>();

function once<T>(name: string, run: () => Promise<T>): Promise<T> {
  const running = inFlight.get(name);
  if (running) return running as Promise<T>;
  const p = run().finally(() => inFlight.delete(name));
  inFlight.set(name, p);
  return p;
}

/**
 * Runs an action. Inside a fixture it rejects before any call. A database error (anything but our own two)
 * refreshes the user's rows first, so a device another device made stale catches up and the same tap does not
 * fail twice, then rethrows it. No error signs the user out, `denied` included.
 */
async function guarded<T>(qc: QueryClient, o: Overrides | null, run: () => Promise<T>): Promise<T> {
  refuseInSandbox(o);
  try {
    return await run();
  } catch (e) {
    if (!(e instanceof LoopError) && !(e instanceof SandboxError)) {
      await qc.invalidateQueries({ queryKey: ["db"] }).catch(() => undefined);
      bumpClock();
    }
    throw e;
  }
}

/** The returned day row into the cache, then a refetch. */
async function putDay(qc: QueryClient, row: DayRowDb): Promise<void> {
  qc.setQueryData<DayRowDb[]>(daysQueryKey(row.runId), (rows = []) => [
    ...rows.filter((r) => r.dayKey !== row.dayKey),
    row,
  ]);
  await qc.refetchQueries({ queryKey: daysQueryKey(row.runId) });
}

const MILESTONE: Record<number, "stage" | "program"> = { 5: "stage", 10: "stage", 15: "stage", 20: "program" };

/** The eight `string[]` pools of `Copy.today.celebrationLines` (the section also holds two settings). */
function poolsOf(copy: Copy): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(copy.today.celebrationLines)) if (Array.isArray(v)) out[k] = v as string[];
  return out;
}

export function useLoopActions(): LoopActions {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const o = useOverrides();

  /** The loop now, from the cache; refuses when it is not ready. */
  const ready = () => {
    const loop = readLoop(qc, userId);
    if (!loop.ready || !loop.run) throw new LoopError("not-ready");
    return { ...loop, run: loop.run };
  };
  const copyNow = () => qc.getQueryData<Copy>(copyQueryKey) ?? COPY_FALLBACK;
  const day = (runId: string, key: DayKey, slot: number) => ({ runId, dayKey: key, slot });

  const card = () => {
    const loop = ready();
    if (loop.view.kind !== "card") throw new LoopError("no-card");
    return { loop, view: loop.view };
  };

  return {
    onIt: (opts) =>
      once("onIt", () =>
        guarded(qc, o, async () => {
          const { loop, view } = card();
          const remindAt = opts?.remindAt ?? null;
          const row = await upsertDay({
            ...day(loop.run.id, loop.key, view.slot),
            state: "active",
            onItAt: wallToInstant(loop.now),
            remindAt: remindAt === null ? null : wallToInstant(remindAt),
          });
          track("on_it", { slot: view.slot, remind: remindAt !== null });
          await putDay(qc, row);
          bumpClock();
        }),
      ),

    remind: (at) =>
      once("remind", () =>
        guarded(qc, o, async () => {
          const { loop, view } = card();
          if (view.state !== "active") throw new LoopError("no-card");
          const row = await upsertDay({
            ...day(loop.run.id, loop.key, view.slot),
            remindAt: at === null ? null : wallToInstant(at),
          });
          track("reminder_set", { slot: view.slot, cleared: at === null });
          await putDay(qc, row);
          bumpClock();
        }),
      ),

    notToday: (by) =>
      once("notToday", () =>
        guarded(qc, o, async () => {
          const { loop, view } = card();
          if (view.state === "closed") throw new LoopError("no-card");
          const row = await upsertDay({
            ...day(loop.run.id, loop.key, view.slot),
            state: "closed",
            remindAt: null,
            closedBy: by ?? "user",
          });
          track("not_today", { slot: view.slot, by: by ?? "user" });
          await putDay(qc, row);
          bumpClock();
        }),
      ),

    didIt: () =>
      once("didIt", () =>
        guarded(qc, o, async () => {
          const { loop, view } = card();
          const { run } = loop;
          const slot = view.slot;
          try {
            const copy = copyNow();
            const cms = loop.action(slot);
            const dimension = cms?.dimension ?? loop.program?.primaryDimension ?? "presence";
            const action: LoopAction = {
              id: run.sequence[slot - 1],
              intensity: cms?.intensity ?? "easy",
              feedbackType: cms?.feedbackType ?? "reaction",
              dimension,
            };
            const noRepeat = Math.max(1, copy.today.celebrationLines.noRepeatWithin);
            const all = [...loop.history.flatMap((h) => h.completions), ...run.completions].sort(
              (a, b) => a.completedAt.localeCompare(b.completedAt) || a.slot - b.slot,
            );
            const recent = all
              .map((c) => c.celebrationLine)
              .filter((l): l is string => !!l)
              .slice(-noRepeat);
            const picked = celebrationLine({
              slot,
              carried: view.carried,
              action,
              pools: poolsOf(copy),
              recent,
              noRepeat,
              pick: (l) => l[Math.floor(Math.random() * l.length)],
            }).line;
            const completion = await insertCompletion({
              runId: run.id,
              slot,
              actionId: action.id,
              dimension,
              dayKey: loop.key,
              pulledForward: view.pulled,
              celebrationLine: picked,
            });
            const milestone = MILESTONE[slot] ?? null;
            const uid = userId ?? "";
            qc.setQueryData<CompletionRow[]>(completionsQueryKey(uid), (rows = []) => [
              ...rows.filter((c) => c.id !== completion.id),
              completion,
            ]);
            await Promise.all([
              qc.refetchQueries({ queryKey: completionsQueryKey(uid) }),
              qc.refetchQueries({ queryKey: runsQueryKey(uid) }),
              qc.refetchQueries({ queryKey: daysQueryKey(run.id) }),
              milestone ? qc.refetchQueries({ queryKey: eventsQueryKey(uid) }) : Promise.resolve(),
            ]);
            track("action_completed", { slot, programId: run.programId, pulled: view.pulled });
            if (milestone === "stage") track("stage_completed", { slot, programId: run.programId });
            if (milestone === "program") track("program_completed", { programId: run.programId });
            bumpClock();
            return {
              completion,
              line: completion.celebrationLine ?? picked,
              milestone,
              beat: beatOf({ oneMore: view.pulled }),
            };
          } catch (e) {
            track("action_complete_failed", { slot });
            throw e;
          }
        }),
      ),

    saveFeedback: (id, feedback) =>
      once("saveFeedback", () =>
        guarded(qc, o, async () => {
          await updateCompletion(id, { feedback });
          track("feedback_given", { feedback });
          await qc.refetchQueries({ queryKey: completionsQueryKey(userId ?? "") });
          bumpClock();
        }),
      ),

    saveNote: (id, note) =>
      once("saveNote", () =>
        guarded(qc, o, async () => {
          const text = (note ?? "").trim();
          if ([...text].length > copyNow().today.feedback.noteLimit) throw new LoopError("too-long");
          await updateCompletion(id, { note: text.length === 0 ? null : text });
          track("note_saved", { empty: text.length === 0 });
          await qc.refetchQueries({ queryKey: completionsQueryKey(userId ?? "") });
          bumpClock();
        }),
      ),

    oneMore: () =>
      once("oneMore", () =>
        guarded(qc, o, async () => {
          const loop = ready();
          const v = loop.view;
          if (v.kind !== "done" || !v.canOneMore || v.opensPaywall || v.nextSlot === null) {
            throw new LoopError("no-more");
          }
          const row = await upsertDay({
            ...day(loop.run.id, loop.key, v.nextSlot),
            state: "waiting",
            oneMore: true,
            remindAt: null,
            onItAt: null,
          });
          track("one_more_pulled", { slot: v.nextSlot });
          await putDay(qc, row);
          bumpClock();
        }),
      ),

    swap: (reason) =>
      once("swap", () =>
        guarded(qc, o, async () => {
          const { loop, view } = card();
          const { run } = loop;
          const slot = view.slot;
          const perProgram = copyNow().today.swap.perProgram;
          if (run.swaps.some((s) => s.slot === slot)) throw new LoopError("already-swapped");
          const swapsBefore = run.swaps.length;
          if (swapsBefore >= perProgram) throw new LoopError("no-swaps-left");
          let sequences;
          try {
            sequences = await qc.fetchQuery({
              queryKey: sequencesQueryKey(run.programId),
              queryFn: () => fetchSequences(run.programId),
              retry: retryUnlessContent,
            });
          } catch (e) {
            if (e instanceof ContentError) throw new LoopError("content");
            throw e;
          }
          const entry = sequences.find((s) => s.profile === run.profile)?.slots[slot - 1];
          if (!entry) throw new LoopError("content");
          const target = swapTarget(entry, run.sequence);
          if (target === null) throw new LoopError("no-swap-target");
          const actions = qc.getQueryData<Record<string, Action>>(actionsQueryKey) ?? {};
          const replacement = actions[target];
          if (!replacement) throw new LoopError("content");
          await insertSwap({
            runId: run.id,
            slot,
            originalActionId: run.sequence[slot - 1],
            replacementActionId: target,
            kind: target === entry.backup ? "backup" : "alternate",
            reason,
            programId: run.programId,
            profile: run.profile,
          });
          // The trigger rewrites the sequence, not the day row: an Active card goes back to Waiting.
          if (loop.row.state === "active") {
            const row = await upsertDay({
              ...day(run.id, loop.key, slot),
              state: "waiting",
              remindAt: null,
              onItAt: null,
            });
            qc.setQueryData<DayRowDb[]>(daysQueryKey(run.id), (rows = []) => [
              ...rows.filter((r) => r.dayKey !== row.dayKey),
              row,
            ]);
          }
          const uid = userId ?? "";
          await Promise.all([
            qc.refetchQueries({ queryKey: runsQueryKey(uid) }),
            qc.refetchQueries({ queryKey: swapsQueryKey(run.id) }),
            qc.refetchQueries({ queryKey: daysQueryKey(run.id) }),
          ]);
          track("swap_made", { slot, reason: reason ?? "none" });
          bumpClock();
          return { replacement, left: perProgram - (swapsBefore + 1) };
        }),
      ),
  };
}
