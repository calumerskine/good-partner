import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { Screen } from "@/components/screen";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Collapsible } from "@/components/ui/collapsible";
import { Pill } from "@/components/ui/pill";
import { Surface } from "@/components/ui/surface";
import { Copy } from "@/constants/copy";
import { BottomTabInset, TokenHex } from "@/constants/theme";
import { useAction } from "@/hooks/use-action";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCompletedActions } from "@/hooks/use-completions";
import { useTodayPage } from "@/hooks/use-pages";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { fill } from "@/utils/fill";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { computeStreak } from "@/utils/program/streak";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { CheckCircle2, Clock, Flame, Trophy } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";

function isTodaysActionDone(lastCompletedAt: string | null): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const now = Date.now();
  const hoursSinceCompletion = (now - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === new Date().toDateString();
}

function ProgressTrack({ percent }: { percent: number }) {
  return (
    <View
      className="h-1.5 overflow-hidden rounded-full bg-track dark:bg-track-dark"
      accessibilityElementsHidden
    >
      <View
        style={{ width: `${Math.min(Math.max(percent, 0), 1) * 100}%` }}
        className="h-full rounded-full bg-primary dark:bg-primary-dark"
      />
    </View>
  );
}

export default function TodayScreen() {
  const page = useTodayPage();
  const c = page.data;
  const scheme = useColorScheme();
  const tokens = scheme === "dark" ? TokenHex.dark : TokenHex.light;
  const {
    data: progress,
    isLoading: progressLoading,
    isError: progressError,
  } = useUserProgress();
  const {
    data: programs,
    isLoading: programsLoading,
    isError: programsError,
  } = usePrograms();

  const program = useMemo(() => {
    if (!programs || !progress) return null;
    return programs.find((p) => p.programId === progress.programId) ?? null;
  }, [programs, progress]);

  const doneToday = progress
    ? isTodaysActionDone(progress.lastCompletedAt)
    : false;

  const currentDayInfo = useMemo(() => {
    if (!program || !progress) return null;
    // When today's action is done, currentDay has been bumped to the next day.
    // Use completedActions to show the day just finished instead.
    const dayToShow = doneToday
      ? progress.completedActions
      : progress.currentDay;
    return computeCurrentDayInfo(dayToShow, program);
  }, [program, progress, doneToday]);

  const { data: action, isLoading: actionLoading } = useAction(
    currentDayInfo?.actionId ?? undefined,
  );

  const { data: completedActions, isLoading: completionsLoading } =
    useCompletedActions(progress?.programId);

  const streak = useMemo(
    () => computeStreak((completedActions ?? []).map((c) => c.completedAt)),
    [completedActions],
  );

  const [showEvents, setShowEvents] = useState(false);
  const hideEvents = useCallback(() => setShowEvents(false), []);
  const queryClient = useQueryClient();

  const completeAction = useMutation({
    mutationFn: async () => {
      if (!progress) return;
      const { error } = await supabase.from("user_action_completions").insert({
        user_id: (await supabase.auth.getSession()).data.session?.user.id ?? "",
        program_id: progress.programId,
        day_number: progress.completedActions + 1,
        action_id: currentDayInfo?.actionId ?? "",
      });
      if (error) throw error;
    },
    retry: 2,
    onSuccess: () => {
      queryClient.setQueryData(userProgressQueryKey, (old: unknown) => {
        const prev = old as UserProgress | null | undefined;
        if (!prev) return prev as UserProgress | null;
        return {
          ...prev,
          completedActions: prev.completedActions + 1,
          lastCompletedAt: new Date().toISOString(),
          currentDay: prev.currentDay + 1,
        };
      });
      queryClient.invalidateQueries({ queryKey: eventQueueQueryKey });
      queryClient.invalidateQueries({
        queryKey: completedActionsQueryKey(progress!.programId),
      });
      setShowEvents(true);
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: userProgressQueryKey });
    },
  });

  const isLoading =
    progressLoading || programsLoading || actionLoading || completionsLoading;

  if (page.isLoading || isLoading) {
    return (
      <Screen padding={{ top: 32, x: 24 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {Copy.chrome.loading}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  // Distinguish "the fetch failed" from "you have no program" — the same blank
  // screen for both used to send users back through onboarding for a network blip.
  if (progressError || programsError) {
    return (
      <StateView
        state={c?.errorState}
        fallback={Copy.today.errorState}
        onPress={() => {
          queryClient.invalidateQueries({ queryKey: userProgressQueryKey });
          queryClient.invalidateQueries({ queryKey: programsQueryKey });
        }}
      />
    );
  }

  if (!progress) {
    return (
      <StateView state={c?.noProgramState} fallback={Copy.today.noProgramState} />
    );
  }

  const isProgramComplete = progress.completedActions >= progress.totalActions;
  const nextDay = progress.currentDay;
  const progressPercent =
    progress.totalActions > 0
      ? progress.completedActions / progress.totalActions
      : 0;

  const traits = program
    ? [program.primaryDimension, program.supportingDimension].filter(Boolean)
    : [];

  return (
    <View className="flex-1">
      <Screen
        scroll
        padding={{ top: 24, x: 20 }}
        bottomInset={BottomTabInset}
        contentContainerStyle={{ gap: 20, paddingBottom: 32 }}
      >
        {/* Header block: title, traits, streak, progress — one group, no card.
            Leaving it on the canvas keeps the action card the only white
            surface, so the eye lands on the thing you actually have to do. */}
        <View className="gap-3.5">
          <View className="gap-1.5">
            {c?.title ? (
              <ThemedText
                type="eyebrow"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {c.title}
              </ThemedText>
            ) : null}
            <ThemedText type="cardTitle">
              {program?.name ?? progress.programName}
            </ThemedText>
          </View>

          <View className="flex-row flex-wrap items-center gap-2">
            {traits.map((trait) => (
              <Pill
                key={trait}
                className="bg-canvas-subtle dark:bg-canvas-subtle-dark px-2.5 py-1"
                textClassName="capitalize"
              >
                {trait}
              </Pill>
            ))}
            {streak > 0 ? (
              <Pill
                icon={<Flame size={13} color={tokens.success} />}
                className="border-transparent bg-success-soft dark:bg-success-soft-dark px-2.5 py-1"
                textClassName="text-success dark:text-success-dark"
              >
                {fill(c?.streakLabel ?? Copy.today.streakLabel, {
                  days: streak,
                })}
              </Pill>
            ) : null}
          </View>

          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <ThemedText
                type="smallBold"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {fill(c?.dayCounterLabel ?? Copy.today.dayCounterLabel, {
                  day: currentDayInfo?.dayNumber ?? progress.completedActions,
                  total: progress.totalActions,
                })}
              </ThemedText>
              {currentDayInfo?.weekTheme ? (
                <ThemedText
                  type="small"
                  numberOfLines={1}
                  className="flex-shrink text-content-muted dark:text-content-muted-dark"
                >
                  {currentDayInfo.weekTheme}
                </ThemedText>
              ) : null}
            </View>

            <ProgressTrack percent={progressPercent} />
          </View>
        </View>

        {/* Action as hero */}
        {isProgramComplete ? (
          <Surface className="items-center gap-4 py-8">
            <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-4">
              <Trophy size={40} color={tokens.success} />
            </View>
            <ThemedText type="cardTitle" className="text-center">
              {c?.programCompleteState?.heading ??
                Copy.today.programCompleteState.heading}
            </ThemedText>
            <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
              {fill(
                c?.programCompleteState?.body ??
                  Copy.today.programCompleteState.body,
                {
                  total: progress.totalActions,
                  program: progress.programName,
                },
              )}
            </ThemedText>
          </Surface>
        ) : doneToday ? (
          // Done: the card collapses to a banner. The action text has served
          // its purpose — repeating it under a "complete" badge just adds noise.
          <Surface className="flex-row items-center gap-3">
            <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-2">
              <CheckCircle2 size={20} color={tokens.success} />
            </View>
            <View className="flex-1">
              <ThemedText type="smallBold">
                {fill(c?.doneTodayHeading ?? Copy.today.doneTodayHeading, {
                  day: currentDayInfo?.dayNumber ?? progress.completedActions,
                })}
              </ThemedText>
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {fill(c?.doneTodayBody ?? Copy.today.doneTodayBody, {
                  day: nextDay,
                })}
              </ThemedText>
            </View>
          </Surface>
        ) : action ? (
          <Surface className="gap-4">
            <View className="flex-row items-center justify-between gap-3">
              <ThemedText
                type="eyebrow"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {c?.actionTitle ?? Copy.today.actionTitle}
              </ThemedText>
              {action.estimatedMinutes ? (
                <Pill
                  icon={<Clock size={13} color={tokens.contentMuted} />}
                  className="border-transparent bg-canvas-subtle dark:bg-canvas-subtle-dark px-2.5 py-1"
                >
                  {fill(c?.durationLabel ?? Copy.today.durationLabel, {
                    minutes: action.estimatedMinutes,
                  })}
                </Pill>
              ) : null}
            </View>

            <View className="gap-2">
              <ThemedText type="cardTitle">{action.title}</ThemedText>
              {action.description ? (
                <ThemedText className="text-content-muted dark:text-content-muted-dark">
                  {action.description}
                </ThemedText>
              ) : null}
            </View>

            {action.rationale ? (
              <View className="gap-1.5 border-t border-border/50 dark:border-border-dark/50 pt-4">
                <ThemedText
                  type="eyebrow"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {c?.rationaleLabel ?? Copy.today.rationaleLabel}
                </ThemedText>
                <ThemedText
                  type="small"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {action.rationale}
                </ThemedText>
              </View>
            ) : null}

            <Button
              onPress={() => completeAction.mutate()}
              loading={completeAction.isPending}
            >
              {c?.completeCta ?? Copy.today.completeCta}
            </Button>
          </Surface>
        ) : (
          // Both branches used to differ only for our benefit; one of them told
          // the user to "check Sanity". Same user-facing copy either way now.
          <Surface className="gap-3">
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {c?.noActionState?.heading ?? Copy.today.noActionState.heading}
            </ThemedText>
          </Surface>
        )}

        {/* Previous days. One entry is not a history worth collapsing — the
            banner above already says you did today's. */}
        {completedActions && completedActions.length > 1 && (
          <Collapsible
            title={fill(c?.historyLabel ?? Copy.today.historyLabel, {
              count: completedActions.length,
            })}
          >
            <View className="gap-1">
              {completedActions.map((ca) => (
                <View
                  key={ca.id}
                  className="flex-row items-center gap-3 rounded-xl px-1 py-2.5"
                >
                  <CheckCircle2 size={16} color={tokens.success} />
                  <ThemedText type="smallBold" className="flex-1">
                    {fill(c?.historyRowLabel ?? Copy.today.historyRowLabel, {
                      day: ca.dayNumber,
                    })}
                  </ThemedText>
                  {ca.reflection ? (
                    <ThemedText
                      type="small"
                      className="capitalize text-content-muted dark:text-content-muted-dark"
                    >
                      {ca.reflection}
                    </ThemedText>
                  ) : null}
                </View>
              ))}
            </View>
          </Collapsible>
        )}
      </Screen>

      {showEvents && (
        <View className="absolute inset-0 bg-canvas dark:bg-canvas-dark">
          <EventQueueConsumer onComplete={hideEvents} />
        </View>
      )}
    </View>
  );
}
