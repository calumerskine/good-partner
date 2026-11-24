import { useEffect, useRef, useState } from "react";
import type { CompleteDay } from "@/hooks/use-complete-day";
import type { CompletionRow } from "@/utils/program/celebration-plan";

/** The gallery's write: resolves at 700 ms, slowly (1.7 s), or fails — `mark-done-commit`'s Write selector. */
export type CaptureWrite = "ok" | "slow" | "fail";

const AFTER: Record<CaptureWrite, number> = { ok: 700, slow: 1700, fail: 700 };

/**
 * A stand-in for `useCompleteDay` in the UI capture gallery: the same shape,
 * no network, so the commit and the cascade can be watched against each of
 * the reference's three write cases without writing the fixture's day for
 * the signed-in user. A row resolves to the day on screen.
 */
export function useCaptureWrite(
  mode: CaptureWrite | undefined,
  day: { programId: number; dayNumber: number; actionId: string } | null,
): CompleteDay {
  const [state, setState] = useState<CompleteDay["state"]>("idle");
  const [row, setRow] = useState<CompletionRow | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return {
    state,
    row,
    commit() {
      if (!mode || !day || state === "pending") return false;
      setState("pending");
      timer.current = setTimeout(() => {
        timer.current = null;
        if (mode === "fail") {
          setState("failed");
          return;
        }
        setRow({ program_id: day.programId, day_number: day.dayNumber, action_id: day.actionId });
        setState("idle");
      }, AFTER[mode]);
      return true;
    },
    clearFailure: () => setState((s) => (s === "failed" ? "idle" : s)),
  };
}
