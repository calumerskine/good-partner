import { FadeIn } from "@/components/animation";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { Screen } from "@/components/screen";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { ActionCard } from "@/components/ui/action-card";
import { Button } from "@/components/ui/button";
import { HistoryLogRow } from "@/components/ui/history-log-row";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { StatusBadge } from "@/components/ui/status-badge";
import { Copy } from "@/constants/copy";
import { BottomTabInset } from "@/theme";
import { useAction, useActionTitles } from "@/hooks/use-action";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCompletedActions } from "@/hooks/use-completions";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useTodayPage } from "@/hooks/use-pages";
import { usePrograms } from "@/hooks/use-programs";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Motion } from "@/constants/motion";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { computeStreak } from "@/utils/program/streak";
import { isTodaysActionDone } from "@/utils/program/done-today";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import {
  resolveProgressStyle,
  resolveVisualStyle,
} from "@/utils/theme/visual-style";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** Zero-pads a day against the program's length, so the log's numbers line up. */
function padStep(day: number, total: number) {
  return String(day).padStart(String(Math.max(total, 1)).length, "0");
}

/**
 * The first-run entrance, in milliseconds after mount.
 *
 * Fixed delays rather than a chain off `onRevealSettled`: the rest of the app
 * staggers this way, and a callback chain stalls the whole screen the moment a
 * fetch is slow. The card rises while the ruler is still drawing under it —
 * that overlap is what makes it read as one gesture instead of four queued
 * ones, so `card` is deliberately shorter than the full 20-tick draw.
 */
const FirstRunDelay = {
  ruler: Motion.stagger.loose,
  card: 480,
  cta: 700,
} as const;

export default function TodayScreen() {
  const page = useTodayPage();
  const c = page.data;
  const config = useAppConfig();
  const badgeStyles = config.data?.badgeStyles;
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

  // Most recent first — the log reads back from today, the way you flip back
  // through a notebook.
  const log = useMemo(
    () => [...(completedActions ?? [])].reverse(),
    [completedActions],
  );
  const loggedIds = useMemo(() => log.map((row) => row.actionId), [log]);
  const { data: actionTitles } = useActionTitles(loggedIds);

  const [showEvents, setShowEvents] = useState(false);
  const hideEvents = useCallback(() => setShowEvents(false), []);

  // Latched, not derived: the completion mutation optimistically bumps
  // `completedActions`, so an inline `progress.completedActions === 0` would
  // flip to false mid-sequence — mid-animation, mid-copy. Same one-shot
  // render-phase hydration `wizard.tsx` uses; a `useState` initialiser cannot
  // work here because `progress` is undefined on the first render.
  const [firstRun, setFirstRun] = useState<boolean | null>(null);
  if (firstRun === null && progress)
    setFirstRun(progress.completedActions === 0);

  // ponytail: one-shot by clearing the prop, not by memoising inside the
  // ruler. `RulerTick`'s effect keys on entry values that `RulerProgress`
  // rebuilds via `schedule.find(...)` on every render — fine for a celebration
  // screen, which renders once and is dismissed, but Today re-renders
  // constantly, so a `reveal` left in place would redraw the whole ruler each
  // time. Ceiling: only one caller on this screen can want a persistent
  // reveal. If a second ever appears, memoise the entries by value in
  // `RulerProgress` instead of clearing here.
  const [revealed, setRevealed] = useState(false);
  const handleRevealSettled = useCallback(() => {
    haptics.success();
    setRevealed(true);
  }, []);
  const revealing = firstRun === true && !revealed;
  const queryClient = useQueryClient();
  const reduceMotion = useReduceMotion();
  const overlayFadeDuration = reduceMotion ? 0 : Motion.duration.base;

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

  // Both resolvers are total — an unset or unrecognised CMS value gives the
  // house style, so these are safe to compute before the data has arrived.
  const visual = resolveVisualStyle(action?.visualStyle);
  const progressStyle = resolveProgressStyle(c?.progressStyle);

  // Undefined when the action's tag matches no configured dimension, which is
  // the signal to fall back to the ordinary eyebrow — a raw id or a literal
  // "{dimension}" must never reach the user.
  const focusDimension = config.data?.dimensions.find(
    (d) => d.id === action?.primaryDimensionTag,
  )?.name;

  const isLoading =
    progressLoading || programsLoading || actionLoading || completionsLoading;

  if (page.isLoading || isLoading) {
    return (
      <Screen padding={{ top: 32, x: 24 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="labelMono"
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
      <StateView
        state={c?.noProgramState}
        fallback={Copy.today.noProgramState}
      />
    );
  }

  const isProgramComplete = progress.completedActions >= progress.totalActions;
  const nextDay = progress.currentDay;
  const shownDay = currentDayInfo?.dayNumber ?? progress.completedActions;

  return (
    <View className="flex-1">
      <Screen
        scroll
        padding={{ top: 20, x: 24 }}
        bottomInset={BottomTabInset}
        contentContainerStyle={{ gap: 28, paddingBottom: 40 }}
      >
        {/* Masthead. Two facts — where you are, how long you've kept it up —
            with the program's name under them as a standing head. */}
        <FadeIn>
          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <ThemedText
                type="labelMono"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {c?.title ?? Copy.today.title}
              </ThemedText>
              {streak > 0 ? (
                <ThemedText
                  type="labelMono"
                  className="text-accent dark:text-accent-dark"
                >
                  {fill(c?.streakLabel ?? Copy.today.streakLabel, {
                    days: streak,
                  })}
                </ThemedText>
              ) : null}
            </View>
            <ThemedText type="subheadSerif">
              {program?.name ?? progress.programName}
            </ThemedText>
          </View>
        </FadeIn>

        <FadeIn delay={firstRun ? FirstRunDelay.ruler : 0}>
          {/* The one place the ruler is an event rather than a record: on the
              very first Today it draws itself, so day one's mark lands on the
              object the bridge screen handed over blank. Cleared the moment it
              settles — see `revealed`. */}
          <RulerProgress
            currentStep={shownDay}
            totalSteps={progress.totalActions}
            variant={progressStyle}
            accentToken={visual.accentToken}
            label={fill(c?.stepCaption ?? Copy.today.stepCaption, {
              day: shownDay,
              total: progress.totalActions,
              minutes: action?.estimatedMinutes ?? 0,
            })}
            meta={currentDayInfo?.weekTheme}
            reveal={revealing ? { kind: "all" } : undefined}
            onRevealSettled={revealing ? handleRevealSettled : undefined}
          />
        </FadeIn>

        <FadeIn delay={firstRun ? FirstRunDelay.card : 0}>
          {isProgramComplete ? (
            <View className="gap-3">
              <ThemedText type="headingSerif">
                {c?.programCompleteState?.heading ??
                  Copy.today.programCompleteState.heading}
              </ThemedText>
              <ThemedText
                type="bodySans"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {fill(
                  c?.programCompleteState?.body ??
                    Copy.today.programCompleteState.body,
                  {
                    total: progress.totalActions,
                    program: progress.programName,
                  },
                )}
              </ThemedText>
            </View>
          ) : doneToday ? (
            // Done: the action text has served its purpose. Repeating it under
            // a "complete" badge is noise — the ruler already shows the mark.
            <View className="gap-2">
              <ThemedText type="headingSerif">
                {fill(c?.doneTodayHeading ?? Copy.today.doneTodayHeading, {
                  day: shownDay,
                })}
              </ThemedText>
              <ThemedText
                type="labelMono"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {fill(c?.doneTodayBody ?? Copy.today.doneTodayBody, {
                  day: nextDay,
                })}
              </ThemedText>
            </View>
          ) : action ? (
            <ActionCard
              // On the first run the eyebrow names why *this* action, which is
              // the one thing onboarding earned the right to say. Without a
              // matching config dimension it falls back rather than printing a
              // raw tag id.
              eyebrow={
                firstRun && focusDimension
                  ? fill(c?.focusLabel ?? Copy.today.focusLabel, {
                      dimension: focusDimension,
                    })
                  : (c?.actionTitle ?? Copy.today.actionTitle)
              }
              meta={
                <StatusBadge
                  value={action.intensityLevel}
                  styles={badgeStyles}
                />
              }
              title={action.title}
              body={action.description}
              aside={
                action.rationale
                  ? {
                      label: c?.rationaleLabel ?? Copy.today.rationaleLabel,
                      body: action.rationale,
                    }
                  : null
              }
              style={action.visualStyle}
              footer={
                <FadeIn
                  delay={firstRun ? FirstRunDelay.cta : 0}
                  className="gap-3"
                >
                  <Button
                    onPress={() => {
                      haptics.press();
                      completeAction.mutate();
                    }}
                    loading={completeAction.isPending}
                  >
                    {firstRun
                      ? (c?.firstRunCta ?? Copy.today.firstRunCta)
                      : (c?.completeCta ?? Copy.today.completeCta)}
                  </Button>
                  {firstRun ? (
                    <ThemedText
                      type="captionSans"
                      className="text-content-muted dark:text-content-muted-dark"
                    >
                      {c?.firstRunCaption ?? Copy.today.firstRunCaption}
                    </ThemedText>
                  ) : null}
                </FadeIn>
              }
            />
          ) : (
            // Both branches used to differ only for our benefit; one of them
            // told the user to "check Sanity". Same user-facing copy either
            // way now.
            <ThemedText
              type="bodySans"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {c?.noActionState?.heading ?? Copy.today.noActionState.heading}
            </ThemedText>
          )}
        </FadeIn>

        {/* The log. One entry is not a history worth a heading — the ruler and
            the line above already say you kept today. */}
        {log.length > 1 ? (
          <View>
            <ThemedText
              type="labelMono"
              className="pb-2 text-content-muted dark:text-content-muted-dark"
            >
              {fill(c?.historyLabel ?? Copy.today.historyLabel, {
                count: log.length,
              })}
            </ThemedText>
            {log.map((row) => (
              <HistoryLogRow
                key={row.id}
                step={padStep(row.dayNumber, progress.totalActions)}
                title={
                  actionTitles?.[row.actionId] ??
                  fill(c?.historyRowLabel ?? Copy.today.historyRowLabel, {
                    day: row.dayNumber,
                  })
                }
                tag={row.reflection}
                badgeStyles={badgeStyles}
              />
            ))}
          </View>
        ) : null}
      </Screen>

      {showEvents && (
        <FadeIn
          slide={false}
          duration={overlayFadeDuration}
          className="absolute inset-0"
        >
          <View className="flex-1 bg-canvas dark:bg-canvas-dark">
            <EventQueueConsumer onComplete={hideEvents} />
          </View>
        </FadeIn>
      )}
    </View>
  );
}
