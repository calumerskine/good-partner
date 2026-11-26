import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLatestProgram } from "@/hooks/use-user-progress";
import { usePrograms } from "@/hooks/use-programs";
import { useAction } from "@/hooks/use-action";
import { useCompletedActions } from "@/hooks/use-completions";
import { errorReason, track } from "@/utils/analytics";
import { computeStreak } from "@/utils/program/streak";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { todayDay } from "@/utils/program/today-day";
import type { CompletionRow } from "@/utils/program/celebration-plan";
import {
  SERVER_CHECK_RESERVE_MS,
  WRITE_BUDGET_MS,
  writeOutcome,
} from "@/utils/program/write-outcome";
import {
  completedActionsQueryKey,
  fetchCompletion,
  insertCompletion,
  lifetimeStatsQueryKey,
} from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import {
  latestProgramQueryKey,
  userProgressQueryKey,
} from "@/utils/supabase/api/user-progress";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

/** Pause between attempts; also capped by what is left of the insert's share of the budget. */
const RETRY_PAUSE_MS = 600;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Runs `work` with a signal that aborts after `ms`, so a hung request is
 * cancelled at the budget rather than left to land after the failure shows.
 */
async function abortingAfter<T>(
  ms: number,
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(ms, 0));
  try {
    return await work(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/** A Supabase error's code, or "network" for a failure that never reached Postgres. */
function codeOf(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === "string" && code ? code : "network";
}

export type CompleteDay = {
  state: "idle" | "pending" | "failed";
  /** Writes the day. Ignored while a write is pending, and when today is already
   *  kept or the program is over; after a failure it retries. True when a
   *  write started (the commit's stamp plays only then). */
  commit(): boolean;
  /** The row the server kept, once the write has resolved. */
  row: CompletionRow | null;
  /** Clears `failed` back to `idle` (the inline notice is dismissed or the day changes). */
  clearFailure(): void;
};

/**
 * The day's write — never optimistic. `commit()` takes the press frame and
 * returns; the state is `pending` until the server has kept the day, then `row`
 * is set and the caches are patched. A failure asks the server whether the day
 * landed anyway before retrying, inside a 10 s budget that covers every attempt.
 */
export function useCompleteDay(): CompleteDay {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user?.id ?? "";
  // The same read and the same day-number as the screen (`todayDay`), so the
  // write can never keep a different day from the one on screen.
  const { data: progress } = useLatestProgram();
  const { data: programs } = usePrograms();
  const { data: completed } = useCompletedActions(progress?.programId);

  const program = progress
    ? (programs?.find((p) => p.programId === progress.programId) ?? null)
    : null;
  const openDay = progress ? todayDay(progress).openDay : null;
  const dayNumber = openDay ?? 0;
  const info = program && openDay !== null ? computeCurrentDayInfo(openDay, program, progress?.swaps) : null;
  const { data: action } = useAction(info?.actionId ?? undefined);

  const [state, setState] = useState<CompleteDay["state"]>("idle");
  const [row, setRow] = useState<CompletionRow | null>(null);
  // A ref as well as state: a second press lands before the re-render that
  // would show `pending`, and must still be ignored.
  const inFlight = useRef(false);

  const commit = (): boolean => {
    if (inFlight.current || !progress || !info?.actionId) return false;
    // Nothing open: today is kept already (or the program is over). Writing
    // `completedActions + 1` now would keep tomorrow's day today. Re-checked at
    // the press, against the clock, not the render.
    if (todayDay(progress).openDay !== dayNumber) return false;
    inFlight.current = true;
    setState("pending");

    const input = {
      programId: progress.programId,
      dayNumber,
      actionId: info.actionId,
    };
    const streakBefore = computeStreak((completed ?? []).map((c) => c.completedAt));

    void (async () => {
      const startedAt = Date.now();
      let kept: CompletionRow | null = null;
      let lastError: unknown = null;

      const deadline = startedAt + WRITE_BUDGET_MS;
      const left = () => deadline - Date.now();

      while (kept === null) {
        // An insert gets the budget minus what the server check needs, so the
        // whole attempt, check included, ends inside the budget.
        const insertShare = left() - SERVER_CHECK_RESERVE_MS;
        if (insertShare <= 0) break;

        let errorCode: string | null = null;
        try {
          kept = await abortingAfter(insertShare, (signal) =>
            insertCompletion(input, signal),
          );
          break;
        } catch (e) {
          lastError = e;
          errorCode = codeOf(e);
        }

        // The write may have landed though the answer did not: ask the server.
        let existing: CompletionRow | null = null;
        try {
          existing = await abortingAfter(left(), (signal) =>
            fetchCompletion(input.programId, input.dayNumber, signal),
          );
        } catch {
          // Offline, or the same trouble as the write: not kept as far as we know.
        }

        const outcome = writeOutcome({
          errorCode,
          serverHasRow: existing !== null,
          elapsedMs: Date.now() - startedAt,
          budgetMs: WRITE_BUDGET_MS,
        });
        if (outcome === "success" && existing) {
          kept = existing;
        } else if (outcome === "failed") {
          break;
        } else {
          // A duplicate key that could not be read back lands here too: the
          // loop's own budget check bounds it.
          await wait(Math.min(RETRY_PAUSE_MS, Math.max(left() - SERVER_CHECK_RESERVE_MS, 0)));
        }
      }

      if (!kept) {
        track("action_complete_failed", {
          program_id: input.programId,
          day_number: input.dayNumber,
          reason: errorReason(lastError),
        });
        // The write may still land late; let the next read find out.
        queryClient.invalidateQueries({ queryKey: userProgressQueryKey });
        queryClient.invalidateQueries({ queryKey: latestProgramQueryKey });
        queryClient.invalidateQueries({
          queryKey: completedActionsQueryKey(input.programId),
        });
        inFlight.current = false;
        setState("failed");
        return;
      }

      const keptRow = kept;
      const completedAt = new Date().toISOString();
      const patchProgress = (old: UserProgress | null | undefined) =>
        old && old.programId === keptRow.program_id
          ? {
              ...old,
              completedActions: Math.max(old.completedActions, keptRow.day_number),
              currentDay: Math.min(keptRow.day_number + 1, old.totalActions),
              lastCompletedAt: completedAt,
            }
          : old;
      queryClient.setQueryData<UserProgress | null>(userProgressQueryKey, patchProgress);
      queryClient.setQueryData<UserProgress | null>(latestProgramQueryKey, patchProgress);
      queryClient.setQueryData<CompletedAction[]>(
        completedActionsQueryKey(keptRow.program_id),
        (old) =>
          old && !old.some((c) => c.dayNumber === keptRow.day_number)
            ? [
                ...old,
                {
                  id: `kept-${keptRow.program_id}-${keptRow.day_number}`,
                  userId,
                  programId: keptRow.program_id,
                  dayNumber: keptRow.day_number,
                  actionId: keptRow.action_id,
                  completedAt,
                  reflection: null,
                  note: null,
                },
              ]
            : old,
      );
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey });
      // Profile's figures count this day now; they are not patched, only re-read.
      queryClient.invalidateQueries({ queryKey: lifetimeStatsQueryKey });

      track("action_completed", {
        program_id: keptRow.program_id,
        day_number: keptRow.day_number,
        week: info.weekNumber,
        streak_before: streakBefore,
        minutes: action?.estimatedMinutes ?? null,
      });

      inFlight.current = false;
      setRow(keptRow);
      setState("idle");
    })();
    return true;
  };

  const clearFailure = useCallback(() => setState((s) => (s === "failed" ? "idle" : s)), []);

  return { state, commit, row, clearFailure };
}
