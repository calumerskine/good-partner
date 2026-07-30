import { useCallback, useEffect, useState } from "react";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { Copy } from "@/constants/copy";
import { useTodayPage } from "@/hooks/use-pages";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useUserProgress } from "@/hooks/use-user-progress";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { RevealStagger } from "@/utils/program/reveal-schedule";
import type { ProgramCompletePayload } from "@/utils/supabase/types/event-queue";
import { Celebration } from "./celebration";
import type { EventScreenProps } from "./event-screen-props";
import { ProgramWash } from "./program-wash";

/**
 * Counts 0 → `to` over `duration`, in step with the ruler drawing beside it.
 *
 * Deliberately a `setInterval` rather than a Reanimated animated-text bridge:
 * the value is an integer that changes at most twenty times over a second, so
 * the plumbing to drive it on the UI thread would cost more than it saves.
 */
function useCountUp(to: number, duration: number, enabled: boolean) {
  // Starts at 0 and only the interval below ever writes it — the disabled
  // (reduce-motion) end state is derived at return time instead, which is
  // what keeps this out of the "setState synchronously in an effect" trap:
  // no branch here needs to *write* `to`, it just doesn't read `value`.
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min((Date.now() - start) / Math.max(duration, 1), 1);
      setValue(Math.round(t * to));
      if (t >= 1) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [to, duration, enabled]);

  return enabled ? value : to;
}

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload;
  const programName = payload.program_name;
  const { data: page } = useTodayPage();
  const { data: progress } = useUserProgress();
  const reduceMotion = useReduceMotion();

  const total = progress?.totalActions ?? 0;
  // This is when the last tick *starts*, not when its spring settles — the
  // count-up lands slightly before the ruler finishes, which reads fine.
  const drawDuration = Math.max(total - 1, 0) * RevealStagger.all;
  const count = useCountUp(total, drawDuration, !reduceMotion && total > 0);

  const onSettled = useCallback(() => haptics.triumph(), []);

  const state = page?.programCompleteEventState;
  const vars = { program: programName };

  return (
    // The numeral is the count of days kept — the quantity that finishing *is*.
    // It used to be omitted on the grounds that the program has no ordinal,
    // which is still true; the figure here is a total, not a position.
    // Always the last event the trigger emits, so the CTA is never "Continue".
    <Celebration
      background={<ProgramWash />}
      visual={
        progress ? (
          <RulerProgress
            currentStep={total}
            totalSteps={total}
            reveal={{ kind: "all" }}
            onRevealSettled={onSettled}
          />
        ) : null
      }
      numeral={progress ? String(count) : undefined}
      heading={fill(
        state?.heading ?? Copy.celebration.programComplete.heading,
        vars,
      )}
      body={fill(state?.body ?? Copy.celebration.programComplete.body, vars)}
      cta={page?.celebrationFinalCta ?? Copy.celebration.finalCta}
      onDismiss={onDismiss}
    />
  );
}
