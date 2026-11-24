import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useUserProgress } from "@/hooks/use-user-progress";
import { usePrograms } from "@/hooks/use-programs";
import { useAction } from "@/hooks/use-action";
import { useCompletedActions } from "@/hooks/use-completions";
import { errorReason, track } from "@/utils/analytics";
import { computeStreak } from "@/utils/program/streak";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import type { CompletionRow } from "@/utils/program/celebration-plan";
import { writeOutcome } from "@/utils/program/write-outcome";
import {
  completedActionsQueryKey,
  fetchCompletion,
  insertCompletion,
} from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import {
  latestProgramQueryKey,
  userProgressQueryKey,
} from "@/utils/supabase/api/user-progress";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

/** The whole attempt, every retry included (spec §8 #7). */
const BUDGET_MS = 10_000;
/** Pause between attempts; each is also capped by what is left of the budget. */
const RETRY_PAUSE_MS = 600;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

class Timeout extends Error {
  code = "timeout";
}

/** Rejects when the budget runs out, so one hung request cannot hold the attempt open. */
function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const clock = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Timeout("budget spent")), Math.max(ms, 0));
  });
  return Promise.race([work, clock]).finally(() => clearTimeout(timer));
}

/** A Supabase error's code, or "network" for a failure that never reached Postgres. */
function codeOf(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === "string" && code ? code : "network";
}

export type CompleteDay = {
  state: "idle" | "pending" | "failed";
  /** Writes the day. Ignored while a write is pending; after a failure it retries. */
  commit(): void;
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
  const { data: progress } = useUserProgress();
  const { data: programs } = usePrograms();
  const { data: completed } = useCompletedActions(progress?.programId);

  const program = progress
    ? (programs?.find((p) => p.programId === progress.programId) ?? null)
    : null;
  const dayNumber = progress ? progress.completedActions + 1 : 0;
  const info = program ? computeCurrentDayInfo(dayNumber, program) : null;
  const { data: action } = useAction(info?.actionId ?? undefined);

  const [state, setState] = useState<CompleteDay["state"]>("idle");
  const [row, setRow] = useState<CompletionRow | null>(null);
  // A ref as well as state: a second press lands before the re-render that
  // would show `pending`, and must still be ignored.
  const inFlight = useRef(false);

  const commit = () => {
    if (inFlight.current || !progress || !info?.actionId) return;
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

      while (kept === null) {
        let errorCode: string | null = null;
        try {
          kept = await within(
            insertCompletion(input),
            BUDGET_MS - (Date.now() - startedAt),
          );
          break;
        } catch (e) {
          lastError = e;
          errorCode = codeOf(e);
        }

        // The write may have landed though the answer did not: ask the server.
        let existing: CompletionRow | null = null;
        try {
          existing = await within(
            fetchCompletion(input.programId, input.dayNumber),
            Math.max(BUDGET_MS - (Date.now() - startedAt), 1_000),
          );
        } catch {
          // Offline, or the same trouble as the write: not kept as far as we know.
        }

        const outcome = writeOutcome({
          errorCode,
          serverHasRow: existing !== null,
          elapsedMs: Date.now() - startedAt,
          budgetMs: BUDGET_MS,
        });
        if (outcome === "success" && existing) {
          kept = existing;
        } else if (outcome === "failed" || Date.now() - startedAt >= BUDGET_MS) {
          // Also the case where a duplicate key said "kept" but the row could
          // not be read back: the budget still bounds the attempt.
          break;
        } else {
          await wait(
            Math.min(RETRY_PAUSE_MS, Math.max(BUDGET_MS - (Date.now() - startedAt), 0)),
          );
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
                },
              ]
            : old,
      );
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey });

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
  };

  const clearFailure = useCallback(() => setState((s) => (s === "failed" ? "idle" : s)), []);

  return { state, commit, row, clearFailure };
}
