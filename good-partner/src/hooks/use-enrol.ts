import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import type { RelationshipState } from "@/types/domain";
import { track } from "@/utils/analytics";
import { nowDate } from "@/utils/local/clock";
import { keyOf, toWall } from "@/utils/loop/time";
import { actionsQueryKey, fetchActions } from "@/utils/sanity/api/actions";
import { fetchPrograms, programsQueryKey } from "@/utils/sanity/api/programs";
import { fetchSequences, sequencesQueryKey } from "@/utils/sanity/api/sequences";
import { ContentError } from "@/utils/sanity/normalise";
import { retryUnlessContent } from "@/utils/sanity/retry";
import { completionsQueryKey } from "@/utils/supabase/api/completions";
import { fetchProfile, profileQueryKey, updateProfile } from "@/utils/supabase/api/profile";
import { fetchRuns, insertRun, runsQueryKey, type RunRow } from "@/utils/supabase/api/runs";
import { EnrolError, planEnrolment } from "./enrol-plan";
import { refuseInSandbox, useOverrides } from "./overrides";
import { readEntitlements } from "./use-entitlements";

export { EnrolError, type EnrolReason } from "./enrol-plan";

export type EnrolInput = { programId: number; state?: RelationshipState };

/**
 * The core of `useEnrol` (06 §4.11), shared with `useCompleteOnboarding` and the nav's `start` step. Reads
 * everything fresh, plans, saves a changed state only when a run is to be inserted, freezes the 20 ids, and
 * resolves once the runs are refetched. A repeat is safe: an active run of this program writes nothing.
 */
export async function enrolProgram(qc: QueryClient, userId: string, input: EnrolInput): Promise<RunRow> {
  const fresh = { staleTime: 0 } as const;
  const [profile, runs, programs, actions] = await Promise.all([
    qc.fetchQuery({ queryKey: profileQueryKey(userId), queryFn: () => fetchProfile(userId), ...fresh }),
    qc.fetchQuery({ queryKey: runsQueryKey(userId), queryFn: () => fetchRuns(userId), ...fresh }),
    qc.fetchQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms, retry: retryUnlessContent }),
    qc.fetchQuery({ queryKey: actionsQueryKey, queryFn: fetchActions, retry: retryUnlessContent }),
  ]);
  let sequences;
  try {
    sequences = await qc.fetchQuery({
      queryKey: sequencesQueryKey(input.programId),
      queryFn: () => fetchSequences(input.programId),
      retry: retryUnlessContent,
    });
  } catch (e) {
    if (e instanceof ContentError) throw new EnrolError("no-sequence");
    throw e;
  }
  const state = input.state ?? profile?.relationshipState ?? null;
  const plan = planEnrolment({
    programId: input.programId,
    living: profile?.livingSituation ?? null,
    state,
    runs,
    programs,
    sequences,
    actionIds: Object.keys(actions),
    entitlements: readEntitlements(qc),
  });
  if (plan.kind === "existing") {
    return runs.find((r) => r.status === "active" && r.programId === input.programId) as RunRow;
  }
  if (input.state && profile && input.state !== profile.relationshipState) {
    const row = await updateProfile(userId, { relationshipState: input.state });
    qc.setQueryData(profileQueryKey(userId), row);
  }
  const run = await insertRun({
    userId,
    programId: input.programId,
    programName: plan.programName,
    profile: plan.profile,
    sequence: plan.sequence,
    enrolledOn: keyOf(toWall(nowDate())),
  });
  await qc.refetchQueries({ queryKey: runsQueryKey(userId) });
  void qc.invalidateQueries({ queryKey: completionsQueryKey(userId) });
  void qc.invalidateQueries({ queryKey: ["db", "days"] });
  track("program_started", { programId: input.programId, profile: plan.profile });
  return run;
}

/** Starts a program for the signed-in user. Rejects with `EnrolError`, a database error, or `SandboxError`. */
export function useEnrol(): (input: EnrolInput) => Promise<RunRow> {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const o = useOverrides();
  return async (input) => {
    refuseInSandbox(o);
    if (!userId) throw new EnrolError("no-profile");
    return enrolProgram(qc, userId, input);
  };
}
