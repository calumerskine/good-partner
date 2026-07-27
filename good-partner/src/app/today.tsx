import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Collapsible } from "@/components/ui/collapsible";
import { useAction } from "@/hooks/use-action";
import { useCompletedActions } from "@/hooks/use-completions";
import { useTodayPage } from "@/hooks/use-pages";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { CheckCircle, SunIcon } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "react-query";

function isTodaysActionDone(lastCompletedAt: string | null): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const now = Date.now();
  const hoursSinceCompletion = (now - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === new Date().toDateString();
}

export default function TodayScreen() {
  const page = useTodayPage();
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
      queryClient.invalidateQueries(eventQueueQueryKey);
      queryClient.invalidateQueries(
        completedActionsQueryKey(progress!.programId),
      );
      setShowEvents(true);
    },
    onError: () => {
      queryClient.invalidateQueries(userProgressQueryKey);
    },
  });

  const isLoading =
    progressLoading || programsLoading || actionLoading || completionsLoading;

  if (page.isLoading || isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          Loading…
        </ThemedText>
      </View>
    );
  }

  // Distinguish "the fetch failed" from "you have no program" — the same blank
  // screen for both used to send users back through onboarding for a network blip.
  if (progressError || programsError) {
    return (
      <View className="flex-1 items-center justify-center gap-3 p-8">
        <ThemedText type="small" className="text-center">
          Couldn&apos;t load today&apos;s action.
        </ThemedText>
        <Button
          onPress={() => {
            queryClient.invalidateQueries(userProgressQueryKey);
            queryClient.invalidateQueries(programsQueryKey);
          }}
        >
          Try again
        </Button>
      </View>
    );
  }

  if (!progress) {
    return (
      <View className="flex-1 items-center justify-center">
        <ThemedText type="small">
          No active program — complete onboarding to get started
        </ThemedText>
      </View>
    );
  }

  const isProgramComplete = progress.completedActions >= progress.totalActions;
  const progressPercent =
    progress.totalActions > 0
      ? progress.completedActions / progress.totalActions
      : 0;
  const nextDay = progress.currentDay;

  return (
    <View className="flex-1">
      <Screen scroll padding={{ top: 32, x: 24 }}>
        {/* Program header */}
        <View className="gap-4">
          <View className="gap-1">
            <ThemedText type="subtitle">
              {program?.name ?? progress.programName}
            </ThemedText>
            {program && (
              <View className="flex-row gap-2 flex-wrap">
                <View className="rounded-full px-3 py-1 bg-primary/20 dark:bg-primary-dark/20">
                  <ThemedText
                    type="small"
                    className="text-primary dark:text-primary-dark"
                  >
                    {program.primaryDimension}
                  </ThemedText>
                </View>
                {program.supportingDimension && (
                  <View className="rounded-full px-3 py-1 border border-primary/30 dark:border-primary-dark/30">
                    <ThemedText
                      type="small"
                      className="text-primary dark:text-primary-dark"
                    >
                      {program.supportingDimension}
                    </ThemedText>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Progress row */}
          {currentDayInfo && (
            <View className="gap-1">
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                Week {currentDayInfo.weekNumber} · {currentDayInfo.weekTheme}
              </ThemedText>
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                Day {currentDayInfo.dayNumber} of {progress.totalActions}
              </ThemedText>
            </View>
          )}

          {/* Progress bar */}
          <View className="gap-2 flex flex-row items-center justify-between">
            <View className="h-2 rounded overflow-hidden bg-canvas-subtle dark:bg-canvas-subtle-dark flex-1">
              <View
                style={{ width: `${progressPercent * 100}%` }}
                className="h-full rounded bg-primary dark:bg-primary-dark"
              />
            </View>
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {progress.completedActions}/{progress.totalActions}
            </ThemedText>
          </View>
        </View>

        {/* Today's action card */}
        <View className="mt-6">
          {isProgramComplete ? (
            <View className="rounded-[20px] p-6 gap-4 items-center bg-canvas-subtle dark:bg-canvas-subtle-dark">
              <CheckCircle size={48} color="#22c55e" />
              <ThemedText type="subtitle" className="text-center">
                Program Complete!
              </ThemedText>
              <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
                You&apos;ve finished {progress.programName}. Reflect on how far
                you&apos;ve come.
              </ThemedText>
            </View>
          ) : action ? (
            <View className="rounded-[20px] p-6 gap-5 bg-canvas-subtle dark:bg-canvas-subtle-dark">
              <View className="flex-row items-center gap-2">
                <SunIcon size={16} color="gray" />
                <ThemedText
                  type="small"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {page.data?.actionTitle ?? "Today's Action"}
                </ThemedText>
              </View>
              <ThemedText type="subtitle">{action.title}</ThemedText>
              <ThemedText>{action.description}</ThemedText>

              <View className="mt-4">
                {doneToday ? (
                  <View className="items-center gap-2">
                    <View className="flex-row items-center gap-2">
                      <CheckCircle size={20} color="#22c55e" />
                      <ThemedText className="text-green-600 dark:text-green-400">
                        Day {currentDayInfo?.dayNumber} complete!
                      </ThemedText>
                    </View>
                    <ThemedText
                      type="small"
                      className="text-content-muted dark:text-content-muted-dark"
                    >
                      Next up: Day {nextDay} — come back tomorrow
                    </ThemedText>
                  </View>
                ) : (
                  <Button
                    onPress={() => completeAction.mutate()}
                    loading={completeAction.isLoading}
                  >
                    Mark as complete
                  </Button>
                )}
              </View>
            </View>
          ) : (
            <View className="rounded-[20px] p-6 gap-3">
              <ThemedText
                type="small"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {currentDayInfo?.actionId
                  ? "Action not available — check Sanity"
                  : "No action for today"}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Previous days history */}
        {completedActions && completedActions.length > 0 && (
          <View className="mt-6 mb-8">
            <Collapsible title={`Completed (${completedActions.length})`}>
              <View className="gap-2">
                {completedActions.map((ca) => (
                  <View
                    key={ca.id}
                    className="flex-row items-center justify-between py-2 px-3 rounded-xl bg-canvas-subtle/50 dark:bg-canvas-subtle-dark/50"
                  >
                    <View className="flex-row items-center gap-2 flex-1">
                      <ThemedText
                        type="small"
                        className="text-content-muted dark:text-content-muted-dark"
                      >
                        Day {ca.dayNumber}:
                      </ThemedText>
                      <ThemedText
                        type="small"
                        numberOfLines={1}
                        className="flex-1"
                      >
                        {ca.actionId}
                      </ThemedText>
                    </View>
                    <CheckCircle size={14} color="#22c55e" />
                  </View>
                ))}
              </View>
            </Collapsible>
          </View>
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
