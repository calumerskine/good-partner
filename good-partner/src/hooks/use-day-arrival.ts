import { useEffect, useState } from "react";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { useDayKey } from "@/hooks/use-day-key";
import { usePrograms } from "@/hooks/use-programs";
import { useLatestProgram } from "@/hooks/use-user-progress";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { dayArrival } from "@/utils/program/day-arrival";
import { isTodaysActionDone } from "@/utils/program/done-today";
import { getLastDealt, setLastDealt } from "@/utils/local/last-dealt";

type Arrival = ReturnType<typeof dayArrival>;

/**
 * How Today arrives for the day it is showing: `deal` (a day-number not dealt
 * yet on this device), `fade` (same day, cold start) or `none` (resume).
 *
 * Decided once per (program, day-number, has-action) when the data is ready, and
 * held: re-renders, tab switches and keeping the day do not change the answer,
 * so the consumer plays it once. Until the load has settled without error it is
 * `none` and nothing is consumed — a missing action or a failed load never
 * writes `lastDealtDay`, so the first success of the day still deals. Rolling
 * past midnight (see `useDayKey`) moves the day-number and so deals again.
 *
 * `deal` writes `lastDealtDay` as the arrival is decided. Must be used inside a
 * `<Stage>` (through `useDayKey`).
 */
export function useDayArrival(): Arrival {
  const userId = useAuth().session?.user?.id;
  // Re-evaluated when the day rolls over or "done today" flips.
  useDayKey();
  const progressQ = useLatestProgram();
  const programsQ = usePrograms();
  const progress = progressQ.data ?? null;
  const program = progress
    ? (programsQ.data?.find((p) => p.programId === progress.programId) ?? null)
    : null;

  // When today's action is done, currentDay has been bumped to the next day:
  // the day on screen is the one just kept.
  const complete = progress ? progress.completedActions >= progress.totalActions : false;
  const dayNumber = progress
    ? isTodaysActionDone(progress.lastCompletedAt) && progress.completedActions > 0
      ? progress.completedActions
      : progress.currentDay
    : 0;
  const info = program ? computeCurrentDayInfo(dayNumber, program) : null;
  const actionQ = useAction(info?.actionId ?? undefined);

  const errored = progressQ.isError || programsQ.isError || actionQ.isError;
  const loading =
    progressQ.isLoading ||
    programsQ.isLoading ||
    (info?.actionId != null && actionQ.isLoading);
  const hasAction = !complete && !!actionQ.data;

  const [latched, setLatched] = useState<{ key: string; value: Arrival } | null>(null);

  const key =
    !loading && !errored && userId && progress
      ? `${userId}:${progress.programId}:${dayNumber}:${hasAction ? "action" : "bare"}`
      : null;

  // Render-phase hydration, the repo's pattern for a latch: a state set during
  // render re-renders at once, before anything is drawn.
  let current = latched;
  if (key && latched?.key !== key && userId && progress) {
    current = {
      key,
      value: dayArrival({
        dayNumber,
        lastDealtDay: getLastDealt(userId, progress.programId),
        coldStart: latched === null,
        hasAction,
        errored,
      }),
    };
    setLatched(current);
  }

  const dealt = current?.value === "deal" ? current.key : null;
  const programId = progress?.programId;
  useEffect(() => {
    if (dealt && userId && programId != null) setLastDealt(userId, programId, dayNumber);
  }, [dealt, userId, programId, dayNumber]);

  return errored || !current ? "none" : current.value;
}
