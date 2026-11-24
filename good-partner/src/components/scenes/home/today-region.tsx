import { type ReactNode } from "react";
import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { Board } from "@/components/ui/board";
import { DealtCard } from "@/components/ui/dealt-card";
import { HistoryList } from "@/components/ui/history-list";
import { KeptCard } from "@/components/ui/kept-card";
import { AfterSkeleton, Skeleton, SkeletonGroup, useLoadHandoff } from "@/components/ui/skeleton";
import { WeekTrack } from "@/components/ui/week-track";
import { useChrome } from "@/hooks/use-app-config";
import { fill } from "@/utils/fill";
import { tileLabelFor, type TodayController } from "./today-controller";
import { TodayMasthead } from "./today-masthead";

type TodayRegionProps = {
  today: TodayController;
  /** The day's celebration at rest: the track on the day just kept, mint, and
   *  the plaque and pills in the slot the card left. */
  celebration?: { day: number; slot: ReactNode } | null;
};

/**
 * Today's region. Draws what the controller (held by the home scene) says,
 * one component per kind; the footer button and the kept-day sheet are the
 * scene's, outside the camera. While the day's celebration plays, the card's
 * slot holds it instead.
 */
export function TodayRegion({ today, celebration }: TodayRegionProps) {
  const loading = today.kind === "loading";
  const handoff = useLoadHandoff(loading);
  if (loading && !celebration) return <TodayBody today={today} />;
  // The skeleton cross-fades to Today over `dur-fast` (`skeleton-pulse`). One
  // `AfterSkeleton` holds both trees, so a celebration coming and going never
  // fades Today in again.
  return (
    <AfterSkeleton after={handoff}>
      {celebration && today.program ? (
        <TodayCelebrating today={today} day={celebration.day} slot={celebration.slot} />
      ) : (
        <TodayBody today={today} />
      )}
    </AfterSkeleton>
  );
}

/**
 * `celebrate-action` at rest on Today: the masthead and the week track with
 * the day just kept mint and the streak one up, and the celebration in the
 * card's slot. The tiles take no presses: nothing beneath a celebration is
 * live.
 */
function TodayCelebrating({
  today,
  day,
  slot,
}: {
  today: TodayController;
  day: number;
  slot: ReactNode;
}) {
  const { copy } = today;
  const program = today.program;
  if (!program) return null;
  const weekCaption = fill(copy.weekCaption, { week: program.week, theme: program.weekTheme })
    .replace(/\s*·\s*$/, "");
  return (
    <ScreenShell>
      <TodayMasthead
        day={day}
        programName={program.name}
        dayWord={copy.dayWord}
        streak={today.streak}
        streakUnit={copy.streakUnit}
      >
        <WeekTrack
          day={day}
          keptToday
          totalDays={today.totalDays}
          caption={weekCaption}
          tileLabel={tileLabelFor(copy)}
        />
      </TodayMasthead>
      {slot}
    </ScreenShell>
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
          // Only a new day-number rings today's tile (inside `day-arrival`).
          pulseToday={today.arrival === "deal" || today.arrival === "first-run"}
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
 * never flashes a skeleton (§3.7); then it pulses as one (`skeleton-pulse`).
 */
function TodaySkeleton() {
  const chrome = useChrome();
  return (
    <SkeletonGroup label={chrome.loading} className="gap-[24px]">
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
    </SkeletonGroup>
  );
}
