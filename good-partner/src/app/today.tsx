import { FadeIn } from "@/components/animation";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { Screen } from "@/components/screen";
import { StateScreen } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { ActionCard } from "@/components/ui/action-card";
import { Button } from "@/components/ui/button";
import { HistoryLogRow } from "@/components/ui/history-log-row";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useAccess } from "@/hooks/use-access";
import { useAction, useActionTitles } from "@/hooks/use-action";
import { useAppConfig, useChrome } from "@/hooks/use-app-config";
import { useCompletedActions } from "@/hooks/use-completions";
import { useTodayPage } from "@/hooks/use-pages";
import { usePrograms } from "@/hooks/use-programs";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useUserProgress } from "@/hooks/use-user-progress";
import { BottomTabInset } from "@/theme";
import { errorReason, track } from "@/utils/analytics";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import {
  computeCurrentDayInfo,
  DAYS_PER_WEEK,
} from "@/utils/program/compute-day";
import { isTodaysActionDone } from "@/utils/program/done-today";
import { computeStreak } from "@/utils/program/streak";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { supabase } from "@/utils/supabase/client";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { resolveVisualStyle, tagLabel } from "@/utils/theme/visual-style";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import { View } from "react-native";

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
  ruler: Motion.stagger.base + Motion.stagger.row,
  card: 480,
  cta: 700,
} as const;

export default function TodayScreen() {
  const chrome = useChrome();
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
  const [showPaywall, setShowPaywall] = useState(false);
  const access = useAccess();
  const hidePaywall = useCallback(() => setShowPaywall(false), []);

  // The first week's actions are done — the free week has made its case, so
  // this is where the real paywall is asked for, once the celebrations are out
  // of the way. It fires exactly once: `hideEvents` only runs after a
  // completion, and `completedActions` equals a week's length on one day only.
  const actionsDone = progress?.completedActions;
  const hideEvents = useCallback(() => {
    setShowEvents(false);
    if (
      isRevenueCatConfigured &&
      access.state === "trial" &&
      actionsDone === DAYS_PER_WEEK
    ) {
      setShowPaywall(true);
    }
  }, [access.state, actionsDone]);

  // Latched, not derived — and this latch is for the *animation* only. The
  // completion mutation optimistically bumps `completedActions`, so an inline
  // `progress.completedActions === 0` would flip to false mid-sequence and cut
  // the entrance off halfway. Same one-shot render-phase hydration
  // `wizard.tsx` uses; a `useState` initialiser cannot work here because
  // `progress` is undefined on the first render.
  //
  // Copy is a separate concept — see `firstRunCopy` below. Today is a tab
  // mounted once per launch, so this latch survives midnight; the strings must
  // not.
  const [firstRun, setFirstRun] = useState<boolean | null>(null);
  if (firstRun === null && progress)
    setFirstRun(progress.completedActions === 0);

  // ponytail: one-shot by clearing the prop. Not for the reason first written
  // down — `RulerTick` destructures `entry` into primitives before its effect
  // deps, so a persistently-passed `reveal` would *not* redraw on every
  // render. The real reason is `onRevealSettled`: leaving it wired means the
  // settle haptic can fire again if that effect ever re-runs, and the ruler
  // stays an "event" long after it should be a record. Ceiling: one caller.
  // If a second ever wants a persistent reveal, this is the wrong shape.
  const [revealed, setRevealed] = useState(false);
  // Written in the CTA's onPress, read here — a ref rather than state because
  // `onRevealSettled` must keep a stable identity: it is in `RulerTick`'s
  // effect deps, and a new function each render would restart the animation.
  const tapped = useRef(false);
  const handleRevealSettled = useCallback(() => {
    // The 20-tick draw settles at ~1.2s, the CTA is live from ~950ms. Tapping
    // in that window puts the celebration screen — which fires its own haptic
    // — on top of this one.
    if (!tapped.current) haptics.success();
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
      // The event the whole app exists to produce. Fired here rather than in the
      // Button's onPress so a failed insert never counts as a kept day — and
      // read off `progress`, which the optimistic bump below has not touched yet.
      track("action_completed", {
        program_id: progress?.programId ?? null,
        day_number: (progress?.completedActions ?? 0) + 1,
        week: currentDayInfo?.weekNumber ?? null,
        streak_before: streak,
        minutes: action?.estimatedMinutes ?? null,
      });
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
    onError: (e) => {
      // Only after `retry: 2` has given up, so this counts users who genuinely
      // could not log a day — not every flaky request.
      track("action_complete_failed", {
        program_id: progress?.programId ?? null,
        day_number: (progress?.completedActions ?? 0) + 1,
        reason: errorReason(e),
      });
      queryClient.invalidateQueries({ queryKey: userProgressQueryKey });
    },
  });

  // The resolver is total — an unset or unrecognised CMS value gives the
  // house style, so this is safe to compute before the data has arrived.
  const visual = resolveVisualStyle(action?.visualStyle);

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
      <Screen padding={{ top: 32 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="overline"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {chrome.loading}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  // Distinguish "the fetch failed" from "you have no program" — the same blank
  // screen for both used to send users back through onboarding for a network blip.
  if (progressError || programsError) {
    return (
      <StateScreen
        kind="error"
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
      <StateScreen
        kind="empty"
        state={c?.noProgramState}
        fallback={Copy.today.noProgramState}
      />
    );
  }

  const isProgramComplete = progress.completedActions >= progress.totalActions;
  const nextDay = progress.currentDay;
  const shownDay = currentDayInfo?.dayNumber ?? progress.completedActions;

  // What the screen is allowed to *say*, as opposed to what it is allowed to
  // animate. `firstRun` latches at mount and never clears, so a user who
  // completes day one and leaves the app alive overnight would be shown "Begin
  // day 1" over day two's action. This re-derives from present truth instead.
  // No flicker: `onSuccess` batches the optimistic bump with
  // `setShowEvents(true)`, so the celebration overlay is already covering the
  // screen before these strings change.
  const firstRunCopy = firstRun === true && progress.completedActions === 0;

  return (
    <View className="flex-1">
      <Screen
        scroll
        padding={{ top: 24 }}
        bottomInset={BottomTabInset}
        contentContainerStyle={{ gap: 32, paddingBottom: 32 }}
        // The day's action is the screen's one job, so its CTA is pinned.
        footer={
          !isProgramComplete && !doneToday && action ? (
            <FadeIn delay={firstRun ? FirstRunDelay.cta : 0} className="gap-2">
              <Button
                onPress={() => {
                  tapped.current = true;
                  completeAction.mutate();
                }}
                // The commit's haptic, now on the press frame with the travel.
                haptic="press"
                loading={completeAction.isPending}
              >
                {firstRunCopy
                  ? (c?.firstRunCta ?? Copy.today.firstRunCta)
                  : (c?.completeCta ?? Copy.today.completeCta)}
              </Button>
              {firstRunCopy ? (
                <ThemedText
                  type="caption"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {c?.firstRunCaption ?? Copy.today.firstRunCaption}
                </ThemedText>
              ) : null}
            </FadeIn>
          ) : null
        }
      >
        {/* Masthead. Two facts — where you are, how long you've kept it up —
            with the program's name under them as a standing head. */}
        <FadeIn>
          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <ThemedText
                type="overline"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {c?.title ?? Copy.today.title}
              </ThemedText>
              {streak > 0 ? (
                <ThemedText
                  type="overline"
                  className="text-accent dark:text-accent-dark"
                >
                  {fill(c?.streakLabel ?? Copy.today.streakLabel, {
                    days: streak,
                  })}
                </ThemedText>
              ) : null}
            </View>
            <ThemedText type="subhead">
              {program?.name ?? progress.programName}
            </ThemedText>
          </View>
        </FadeIn>

        {/* `duration={0}` on first run: the ticks *are* the entrance, so the
            container must not fade or slide underneath them. Tick one's spring
            (ζ≈0.57, ω_d≈11.7 rad/s) peaks ~270ms after mount; the container is
            solid and stationary from 130ms, so the overshoot — the beat this
            whole screen exists for — plays at full opacity. The delay stays so
            the masthead still leads. */}
        <FadeIn
          delay={firstRun ? FirstRunDelay.ruler : 0}
          duration={firstRun ? 0 : Motion.duration.base}
        >
          {/* The one place the ruler is an event rather than a record: on the
              very first Today it draws itself, so day one's mark lands on the
              object the bridge screen handed over blank. Cleared the moment it
              settles — see `revealed`. */}
          <RulerProgress
            currentStep={shownDay}
            totalSteps={progress.totalActions}
            accentToken={visual.accentToken}
            // No `day`: the numeral beside this caption already is the day.
            // Nothing beside it once the program is done — the minutes and the
            // week theme belong to an action that is no longer on offer.
            label={
              isProgramComplete
                ? undefined
                : fill(c?.stepCaption ?? Copy.today.stepCaption, {
                    total: progress.totalActions,
                    minutes: action?.estimatedMinutes ?? 0,
                  })
            }
            meta={isProgramComplete ? undefined : currentDayInfo?.weekTheme}
            reveal={revealing ? { kind: "all" } : undefined}
            onRevealSettled={revealing ? handleRevealSettled : undefined}
          />
        </FadeIn>

        <FadeIn delay={firstRun ? FirstRunDelay.card : 0}>
          {isProgramComplete ? (
            <View className="gap-2">
              <ThemedText type="heading">
                {c?.programCompleteState?.heading ??
                  Copy.today.programCompleteState.heading}
              </ThemedText>
              <ThemedText
                type="body"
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
              <ThemedText type="heading">
                {fill(c?.doneTodayHeading ?? Copy.today.doneTodayHeading, {
                  day: shownDay,
                })}
              </ThemedText>
              <ThemedText
                type="overline"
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
                firstRunCopy && focusDimension
                  ? fill(c?.focusLabel ?? Copy.today.focusLabel, {
                      dimension: focusDimension,
                    })
                  : (c?.actionTitle ?? Copy.today.actionTitle)
              }
              meta={
                action.intensityLevel ? (
                  <ThemedText
                    type="overline"
                    className="text-accent dark:text-accent-dark"
                  >
                    {tagLabel(badgeStyles, action.intensityLevel)}
                  </ThemedText>
                ) : null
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
            />
          ) : (
            <ThemedText
              type="body"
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
              type="overline"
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

      {/* The week-one prompt. Same screen as the day-8 gate, but dismissible —
          the free week is not over yet, so this asks rather than blocks. */}
      {showPaywall && (
        <FadeIn
          slide={false}
          duration={overlayFadeDuration}
          className="absolute inset-0"
        >
          <View className="flex-1 bg-canvas dark:bg-canvas-dark">
            <PaywallScreen
              dismissible
              source="week_one"
              onDismiss={hidePaywall}
            />
          </View>
        </FadeIn>
      )}
    </View>
  );
}
