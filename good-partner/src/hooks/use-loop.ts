import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { COPY_FALLBACK, type Copy } from "@/constants/copy";
import type { WallMs } from "@/types/domain";
import { nowDate } from "@/utils/local/clock";
import { dayKey } from "@/utils/loop/day-key";
import { toWall } from "@/utils/loop/time";
import type { Entitlements } from "@/utils/loop/types";
import { actionsQueryKey } from "@/utils/sanity/api/actions";
import { appConfigQueryKey } from "@/utils/sanity/api/app-config";
import { copyQueryKey } from "@/utils/sanity/api/copy";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import type { Action } from "@/utils/sanity/types/action";
import type { AppConfig } from "@/utils/sanity/types/app-config";
import type { Program } from "@/utils/sanity/types/program";
import { completionsQueryKey, fetchCompletions, type CompletionRow } from "@/utils/supabase/api/completions";
import { daysQueryKey, fetchDays, type DayRowDb } from "@/utils/supabase/api/days";
import { profileQueryKey, type ProfileRow } from "@/utils/supabase/api/profile";
import { runsQueryKey, type RunRow } from "@/utils/supabase/api/runs";
import { fetchSwaps, swapsQueryKey, type SwapRow } from "@/utils/supabase/api/swaps";
import { pickRun, toSettings } from "./loop/adapt";
import { deriveLoop, WAITING_ROW, type Loop } from "./loop/derive-loop";
import { useActions } from "./use-actions";
import { useAppConfig } from "./use-app-config";
import { useCopy } from "./use-copy";
import { readEntitlements, useEntitlements } from "./use-entitlements";
import { useNow } from "./use-now";
import { usePrograms } from "./use-programs";
import { useProfile, useRuns } from "./use-profile";

export type { Loop, Run } from "./loop/derive-loop";

/** One input: its data, or undefined while it has none; `failed` when it errored with nothing to show. */
type Part<T> = { data: T | undefined; failed: boolean };

type Parts = {
  now: WallMs;
  hasUser: boolean;
  profile: Part<ProfileRow | null>;
  runs: Part<RunRow[]>;
  completions: Part<CompletionRow[]>;
  days: Part<DayRowDb[]>;
  swaps: Part<SwapRow[]>;
  programs: Part<Program[]>;
  actions: Part<Record<string, Action>>;
  config: Part<AppConfig>;
  copy: Copy;
  entitlements: Entitlements;
};

type Built = Omit<Loop, "status"> & { status: Loop["status"] };

/** The loop from its parts, for the hook and for `readLoop` alike (06 §4.9). */
function buildLoop(p: Parts): Built {
  const copy = p.copy;
  const defaults = {
    morning: copy.today.notifications.morningDefault,
    evening: copy.today.notifications.eveningDefault,
  };
  const inHand = pickRun(p.runs.data ?? []).inHand;
  const needed: Part<unknown>[] = [p.profile, p.runs, p.completions, p.programs, p.actions, p.config];
  if (inHand) needed.push(p.days, p.swaps);
  const missing = !p.hasUser || needed.some((n) => n.data === undefined);
  const failed = needed.some((n) => n.data === undefined && n.failed);

  if (!missing) {
    const d = deriveLoop({
      now: p.now,
      profile: p.profile.data ?? null,
      runs: p.runs.data ?? [],
      completions: p.completions.data ?? [],
      days: p.days.data ?? [],
      swaps: p.swaps.data ?? [],
      programs: p.programs.data ?? [],
      actions: p.actions.data ?? {},
      steps: (p.config.data as AppConfig).scoreSteps,
      weeklyTarget: copy.today.position.weeklyTarget,
      defaults,
      entitlements: p.entitlements,
    });
    const { contentError, ...loop } = d;
    return { ...loop, status: contentError ? "error" : "ready" };
  }

  const profile = p.profile.data ?? null;
  const settings = toSettings(profile, defaults);
  return {
    status: failed ? "error" : "loading",
    now: p.now,
    key: dayKey(p.now, settings, inHand?.enrolledOn ?? null),
    run: null,
    history: [],
    row: WAITING_ROW,
    view: { kind: "pending" },
    position: null,
    program: null,
    action: () => null,
    scores: null,
    baseline: null,
    startScores: null,
    entitlements: p.entitlements,
    access: () => "pending",
    settings,
    profile,
  };
}

const part = <T,>(q: { data: T | undefined; isError: boolean }): Part<T> => ({ data: q.data, failed: q.isError });

/** The one derived picture of the user. */
export function useLoop(): Loop {
  const { userId } = useAuth();
  const uid = userId ?? "";
  const profile = useProfile();
  const runs = useRuns();
  const completions = useQuery({
    queryKey: completionsQueryKey(uid),
    queryFn: () => fetchCompletions(uid),
    enabled: !!userId,
  });
  const inHand = pickRun(runs.data ?? []).inHand;
  const runId = inHand?.id ?? "";
  const days = useQuery({ queryKey: daysQueryKey(runId), queryFn: () => fetchDays(runId), enabled: !!inHand });
  const swaps = useQuery({ queryKey: swapsQueryKey(runId), queryFn: () => fetchSwaps(runId), enabled: !!inHand });
  const programs = usePrograms();
  const actions = useActions();
  const config = useAppConfig();
  const copy = useCopy();
  const now = useNow();
  const entitlements = useEntitlements();
  return buildLoop({
    now,
    hasUser: !!userId,
    profile: part(profile),
    runs: part(runs),
    completions: part(completions),
    days: part(days),
    swaps: part(swaps),
    programs: part(programs),
    actions: part(actions),
    config: part(config),
    copy,
    entitlements,
  });
}

/**
 * The loop as the cache holds it now, outside React: the nav and the loop actions decide on this after an
 * `await`, never on a value captured at render.
 */
export function readLoop(qc: QueryClient, userId: string | null): Omit<Loop, "status"> & { ready: boolean } {
  const uid = userId ?? "";
  const cached = <T,>(key: readonly unknown[]): Part<T> => ({
    data: qc.getQueryData<T>(key),
    failed: qc.getQueryState(key)?.status === "error",
  });
  const runs = cached<RunRow[]>(runsQueryKey(uid));
  const inHand = pickRun(runs.data ?? []).inHand;
  const runId = inHand?.id ?? "";
  const { status, ...loop } = buildLoop({
    now: toWall(nowDate()),
    hasUser: !!userId,
    profile: cached<ProfileRow | null>(profileQueryKey(uid)),
    runs,
    completions: cached<CompletionRow[]>(completionsQueryKey(uid)),
    days: cached<DayRowDb[]>(daysQueryKey(runId)),
    swaps: cached<SwapRow[]>(swapsQueryKey(runId)),
    programs: cached<Program[]>(programsQueryKey),
    actions: cached<Record<string, Action>>(actionsQueryKey),
    config: cached<AppConfig>(appConfigQueryKey),
    copy: qc.getQueryData<Copy>(copyQueryKey) ?? COPY_FALLBACK,
    entitlements: readEntitlements(qc),
  });
  return { ...loop, ready: status === "ready" };
}
