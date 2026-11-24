import { useEffect, useState } from "react";
import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { useCoverHud } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { Board } from "@/components/ui/board";
import { DealtCard } from "@/components/ui/dealt-card";
import { HistoryList } from "@/components/ui/history-list";
import { KeptCard } from "@/components/ui/kept-card";
import { Skeleton } from "@/components/ui/skeleton";
import { WeekTrack } from "@/components/ui/week-track";
import { Motion } from "@/constants/motion";
import { useAccess } from "@/hooks/use-access";
import { useChrome } from "@/hooks/use-app-config";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import { DAYS_PER_WEEK } from "@/utils/program/compute-day";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { tileLabelFor, type TodayController } from "./today-controller";
import { TodayMasthead } from "./today-masthead";

/**
 * Today's region. Draws what the controller (held by the home scene) says,
 * one component per kind; the footer button and the kept-day sheet are the
 * scene's, outside the camera.
 *
 * Still carries the queue-driven celebration and the week-one paywall prompt
 * as full-screen overlays: Task 18 replaces both with the director, fed from
 * `today.complete.row`.
 */
export function TodayRegion({ today }: { today: TodayController }) {
  const [showEvents, setShowEvents] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  useCoverHud(showEvents || showPaywall);
  const access = useAccess();
  const reduceMotion = useReduceMotion();
  const overlayFadeDuration = reduceMotion ? 0 : Motion.duration.base;

  // The write resolving is T0: a new kept row raises the celebration. Render-
  // phase, keyed on the row, so it plays once per write.
  const row = today.complete.row;
  const [seenRow, setSeenRow] = useState(row);
  if (row !== seenRow) {
    setSeenRow(row);
    if (row) setShowEvents(true);
  }

  // The first week's actions are done — the free week has made its case, so
  // this is where the real paywall is asked for, once the celebrations are out
  // of the way. Read after the write, when the day on screen is the one kept.
  const hideEvents = () => {
    setShowEvents(false);
    if (
      isRevenueCatConfigured &&
      access.state === "trial" &&
      today.keptToday &&
      today.day === DAYS_PER_WEEK
    ) {
      setShowPaywall(true);
    }
  };

  return (
    <View className="flex-1">
      <TodayBody today={today} />

      {showEvents ? (
        <FadeIn slide={false} duration={overlayFadeDuration} className="absolute inset-0">
          <View className="flex-1 bg-canvas dark:bg-canvas-dark">
            <EventQueueConsumer onComplete={hideEvents} />
          </View>
        </FadeIn>
      ) : null}

      {/* The week-one prompt. Same screen as the day-8 gate, but dismissible —
          the free week is not over yet, so this asks rather than blocks. */}
      {showPaywall ? (
        <FadeIn slide={false} duration={overlayFadeDuration} className="absolute inset-0">
          <View className="flex-1 bg-canvas dark:bg-canvas-dark">
            <PaywallScreen dismissible source="week_one" onDismiss={() => setShowPaywall(false)} />
          </View>
        </FadeIn>
      ) : null}
    </View>
  );
}

/** One branch per kind. Each returns its own tree; nothing is held in a variable. */
function TodayBody({ today }: { today: TodayController }) {
  const { copy } = today;

  if (today.kind === "loading") {
    return (
      <ScreenShell>
        <TodaySkeleton />
      </ScreenShell>
    );
  }

  if (today.kind === "error") {
    return (
      <ScreenShell>
        <View className="flex-1 justify-center">
          <StateView
            kind="error"
            heading={copy.errorState.heading}
            body={copy.errorState.body}
          />
        </View>
      </ScreenShell>
    );
  }

  if (today.kind === "no-program" || !today.program) {
    return (
      <ScreenShell>
        <View className="flex-1 justify-center">
          <StateView
            kind="empty"
            heading={copy.noProgramState.heading}
            body={copy.noProgramState.body}
          />
        </View>
      </ScreenShell>
    );
  }

  const program = today.program;
  const labels = tileLabelFor(copy);
  const weekCaption = fill(copy.weekCaption, { week: program.week, theme: program.weekTheme })
    // A week with no theme reads "Week 2", not "Week 2 · ".
    .replace(/\s*·\s*$/, "");

  if (today.kind === "program-complete") {
    return (
      <ScreenShell>
        <TodayMasthead
          day={today.day}
          programName={program.name}
          dayWord={copy.dayWord}
          streak={today.streak}
          streakUnit={copy.streakUnit}
        >
          <Board
            day={today.totalDays + 1}
            keptToday={false}
            totalDays={today.totalDays}
            tileLabel={labels}
            weekLabel={(week) => fill(copy.boardWeekLabel, { week })}
            onPressKept={today.openKept}
          />
        </TodayMasthead>
        <KeptCard
          title={copy.programCompleteState.heading}
          body={fill(copy.programCompleteState.body, {
            total: today.totalDays,
            program: program.name,
          })}
        />
      </ScreenShell>
    );
  }

  if (today.kind === "done") {
    return (
      <ScreenShell>
        <TodayMasthead
          day={today.day}
          programName={program.name}
          dayWord={copy.dayWord}
          streak={today.streak}
          streakUnit={copy.streakUnit}
        >
          <WeekTrack
            day={today.day}
            keptToday
            totalDays={today.totalDays}
            caption={weekCaption}
            tileLabel={labels}
            onPressKept={today.openKept}
          />
        </TodayMasthead>
        <KeptCard
          title={copy.doneTodayHeading}
          body={fill(copy.doneTodayBody, { day: today.day + 1 })}
        />
        <HistoryList label={fill(copy.historyLabel, { count: today.history.length })} rows={today.history} />
      </ScreenShell>
    );
  }

  if (today.kind === "no-action" || !today.action) {
    return (
      <ScreenShell>
        <TodayMasthead
          day={today.day}
          programName={program.name}
          dayWord={copy.dayWord}
          streak={today.streak}
          streakUnit={copy.streakUnit}
        >
          <WeekTrack
            day={today.day}
            keptToday={false}
            totalDays={today.totalDays}
            caption={weekCaption}
            tileLabel={labels}
            onPressKept={today.openKept}
          />
        </TodayMasthead>
        <StateView
          kind="plain"
          heading={copy.noActionState.heading}
          body={copy.noActionState.body}
        />
      </ScreenShell>
    );
  }

  // `first-run` and `active`: the deal. Days left in the deck after today's.
  const left = Math.max(0, today.totalDays - today.day);
  return (
    <ScreenShell
      deck={
        <Deck
          count={left}
          label={copy.deckLabel}
          accessibilityLabel={fill(copy.deckA11yLabel, { count: left })}
        />
      }
    >
      <TodayMasthead
        day={today.day}
        programName={program.name}
        dayWord={copy.dayWord}
        streak={today.streak}
        streakUnit={copy.streakUnit}
      >
        <WeekTrack
          day={today.day}
          keptToday={false}
          totalDays={today.totalDays}
          caption={weekCaption}
          tileLabel={labels}
          onPressKept={today.openKept}
        />
      </TodayMasthead>
      <DealtCard
        // A new day is a new card: it starts at its own height, on its front.
        key={today.day}
        dimensionId={today.dimension.id}
        dimensionName={today.dimension.name}
        title={today.action.title}
        body={today.action.description}
        why={today.action.rationale}
        minutes={today.action.estimatedMinutes}
        minutesUnit={copy.minutesUnit}
        flipped={today.flipped}
        onFlip={today.flip}
        hintFront={copy.cardFlipHint}
        hintBack={copy.cardBackHint}
      />
      <HistoryList label={fill(copy.historyLabel, { count: today.history.length })} rows={today.history} />
    </ScreenShell>
  );
}

/**
 * The loading state (`today.loading`): the masthead, five tiles and the card
 * as blocks. For the first `delay.spinner` only paper shows, so a fast load
 * never flashes a skeleton (§3.7).
 */
function TodaySkeleton() {
  const chrome = useChrome();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), Motion.delay.spinner);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View
      accessible
      accessibilityLabel={chrome.loading}
      className="gap-[24px]"
      style={{ opacity: shown ? 1 : 0 }}
    >
      <View className="gap-[16px]">
        <View className="flex-row items-end justify-between">
          <View className="gap-[8px]">
            <Skeleton className="h-[14px] w-[120px] rounded-[7px]" />
            <Skeleton className="h-[56px] w-[150px]" />
          </View>
          <Skeleton className="h-[42px] w-[120px] rounded-full" />
        </View>
        <View className="flex-row gap-[10px]">
          <Skeleton className="h-[56px] flex-1 rounded-[14px]" />
          <Skeleton className="h-[56px] flex-1 rounded-[14px]" />
          <Skeleton className="h-[56px] flex-1 rounded-[14px]" />
          <Skeleton className="h-[56px] flex-1 rounded-[14px]" />
          <Skeleton className="h-[56px] flex-1 rounded-[14px]" />
        </View>
      </View>
      <Skeleton className="h-[300px] rounded-[20px]" />
    </View>
  );
}
