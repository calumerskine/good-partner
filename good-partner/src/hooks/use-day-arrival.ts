import { useEffect, useState } from "react";
import { Motion } from "@/constants/motion";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { useDayKey } from "@/hooks/use-day-key";
import { usePrograms } from "@/hooks/use-programs";
import { useLatestProgram } from "@/hooks/use-user-progress";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { dayArrival } from "@/utils/program/day-arrival";
import { todayDay } from "@/utils/program/today-day";
import { getLastDealt, setLastDealt } from "@/utils/local/last-dealt";

type Arrival = ReturnType<typeof dayArrival>;

type Latch = {
  key: string;
  value: Arrival;
  /** `lastDealtDay` is on disk (or there was nothing to write). */
  settled: boolean;
};

/**
 * How Today arrives for the day it is showing: `deal` (a day-number not dealt
 * yet on this device), `fade` (same day, cold start) or `none` (resume).
 *
 * Today is a kept region, mounted while another region is on stage, so the
 * answer is decided and held only while Today is on stage; off stage it is
 * `none` and nothing is written. A day that rolled over in the background deals
 * on the next focus of Today (flows/today.md §3.8). Decided once per (program,
 * day-number, has-action) when the data has settled without error, and held:
 * re-renders do not change it, so the consumer plays it once per day-number.
 * A missing action or a failed load decides nothing and consumes nothing.
 *
 * `deal` writes `lastDealtDay` `Motion.delay.deal` after it is decided, the
 * moment `deal-in` starts; leaving Today before then clears the timer and the
 * deal is still owed. The value stays `deal` for the whole time Today is on
 * stage, including after the write.
 *
 * `onStage` is whether Today is the stage's region and may arrive: the caller
 * also holds it false while the launch splash is up (§3.1: T0 is the later of
 * data ready and the splash gone). Passed in rather than read from
 * `useStage()`, because Today's controller sits above the `<Stage>`.
 */
export function useDayArrival(onStage: boolean): Arrival {
  const userId = useAuth().session?.user?.id;
  // Re-evaluated when the day rolls over or "done today" flips.
  useDayKey(onStage);
  const progressQ = useLatestProgram();
  const programsQ = usePrograms();
  const progress = progressQ.data ?? null;
  const program = progress
    ? (programsQ.data?.find((p) => p.programId === progress.programId) ?? null)
    : null;

  // The same day-number the screen and the write use (`todayDay`).
  const derived = progress ? todayDay(progress) : null;
  const complete = derived?.complete ?? false;
  const dayNumber = derived?.day ?? 0;
  const info = program ? computeCurrentDayInfo(dayNumber, program, progress?.swaps) : null;
  const actionQ = useAction(info?.actionId ?? undefined);

  const errored = progressQ.isError || programsQ.isError || actionQ.isError;
  const loading =
    progressQ.isLoading ||
    programsQ.isLoading ||
    (info?.actionId != null && actionQ.isLoading);
  const hasAction = !complete && !!actionQ.data;

  const [latched, setLatched] = useState<Latch | null>(null);

  const key =
    onStage && !loading && !errored && userId && progress
      ? `${userId}:${progress.programId}:${dayNumber}:${hasAction ? "action" : "bare"}`
      : null;

  // Render-phase hydration, the repo's pattern for a latch: a state set during
  // render re-renders at once, before anything is drawn.
  let current = latched;
  if (key && latched?.key !== key && userId && progress) {
    const value = dayArrival({
      dayNumber,
      lastDealtDay: getLastDealt(userId, progress.programId),
      coldStart: latched === null,
      hasAction,
      errored,
    });
    current = { key, value, settled: value !== "deal" };
    setLatched(current);
  }
  // Left Today with the arrival played: the next focus is a resume, not a replay.
  if (!onStage && latched && latched.settled && latched.value !== "none") {
    current = { ...latched, value: "none" };
    setLatched(current);
  }

  const owed = onStage && current && !current.settled ? current.key : null;
  const programId = progress?.programId;
  useEffect(() => {
    if (!owed || !userId || programId == null) return;
    const timer = setTimeout(() => {
      setLastDealt(userId, programId, dayNumber);
      setLatched((l) => (l && l.key === owed ? { ...l, settled: true } : l));
    }, Motion.delay.deal);
    return () => clearTimeout(timer);
  }, [owed, userId, programId, dayNumber]);

  return !onStage || errored || !current ? "none" : current.value;
}
