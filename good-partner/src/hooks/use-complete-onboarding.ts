import { useQueryClient } from "@tanstack/react-query";
import { beginHandOff, failHandOff, settleHandOff } from "@/components/shell/hand-off";
import { track } from "@/utils/analytics";
import { nowDate } from "@/utils/local/clock";
import { fetchProfile, profileQueryKey, updateProfile } from "@/utils/supabase/api/profile";
import { fetchRuns, runsQueryKey } from "@/utils/supabase/api/runs";
import { supabase } from "@/utils/supabase/client";
import { accountOf } from "./account-of";
import {
  completeOnboardingSteps,
  DIMENSION_IDS,
  OnboardingError,
  onboardingProfilePatch,
  type OnboardingResult,
} from "./onboarding-patch";
import { refuseInSandbox, useOverrides } from "./overrides";
import { enrolProgram } from "./use-enrol";

export type { OnboardingResult } from "./onboarding-patch";
export { OnboardingError, type OnboardingReason } from "./onboarding-patch";

/** The call running now: a second call while it runs gets it, so a double tap makes one set of writes and the
 *  loser cannot release the winner's hand-off. */
let running: Promise<void> | null = null;

/**
 * Ends onboarding (06 §4.11, Rulings §4.5): the answers, then the run, then the stamp, each only when owed.
 * Holds the hand-off from the call until the scene's `onComplete()` (or 2 s after it resolves). A throw before
 * the stamp releases nothing and leaves the user on the account step; a retry writes only what is missing.
 */
export function useCompleteOnboarding(): (r: OnboardingResult) => Promise<void> {
  const qc = useQueryClient();
  const o = useOverrides();
  const complete = async (r: OnboardingResult): Promise<void> => {
    refuseInSandbox(o);
    beginHandOff();
    let enrolled = false;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      const user = data.user;
      const account = accountOf(user);
      if (!user || !account || account.via === "guest") throw new OnboardingError("guest");
      const userId = user.id;
      const fresh = { staleTime: 0 } as const;
      const [profile, runs] = await Promise.all([
        qc.fetchQuery({ queryKey: profileQueryKey(userId), queryFn: () => fetchProfile(userId), ...fresh }),
        qc.fetchQuery({ queryKey: runsQueryKey(userId), queryFn: () => fetchRuns(userId), ...fresh }),
      ]);
      const steps = completeOnboardingSteps({
        onboarded: !!profile?.onboardingCompletedAt,
        anyRun: runs.some((x) => x.status !== "abandoned"),
      });
      let current = profile;

      if (steps.includes("answers")) {
        const baseline = current?.baselineScores ?? null;
        const row = await updateProfile(userId, onboardingProfilePatch(r, { baselineScores: baseline }));
        const scoresOk = baseline !== null || DIMENSION_IDS.every((d) => row.baselineScores?.[d] === r.scores[d]);
        if (!scoresOk || row.relationshipAgeMonths !== r.togetherMonths) throw new OnboardingError("write-mismatch");
        qc.setQueryData(profileQueryKey(userId), row);
        current = row;
      }
      if (steps.includes("enrol")) {
        await enrolProgram(qc, userId, { programId: r.programId });
        enrolled = true;
      }
      if (steps.includes("stamp") && !current?.onboardingCompletedAt) {
        // A failed stamp does not reject: the run exists, and the shell's background write heals it.
        try {
          const row = await updateProfile(userId, { onboardingCompletedAt: nowDate().toISOString() });
          qc.setQueryData(profileQueryKey(userId), row);
        } catch {
          track("stamp_failed", { field: "onboarding_completed_at" });
        }
      }
      await Promise.all([
        qc.refetchQueries({ queryKey: profileQueryKey(userId) }),
        qc.refetchQueries({ queryKey: runsQueryKey(userId) }),
      ]);
    } catch (e) {
      failHandOff();
      throw e;
    }
    if (enrolled) track("onboarding_completed", { programId: r.programId });
    settleHandOff();
  };
  return (r) => {
    if (running) return running;
    const p = complete(r).finally(() => {
      if (running === p) running = null;
    });
    running = p;
    return p;
  };
}
