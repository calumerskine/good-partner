import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { CascadeScope } from "@/components/table/cascade";
import { StampedCard } from "@/components/table/stamp";
import { useDeal } from "@/components/table/use-deal";
import { Board } from "@/components/ui/board";
import { CarrySlot } from "@/components/stage/carry";
import { DealtCard } from "@/components/ui/dealt-card";
import { HistoryList } from "@/components/ui/history-list";
import { KeptCard } from "@/components/ui/kept-card";
import { AfterSkeleton, Skeleton, SkeletonGroup, useLoadHandoff } from "@/components/ui/skeleton";
import { BoardPiece, WeekTrack } from "@/components/ui/week-track";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { actionTags } from "@/utils/action/action-tags";
import { sourcesLine } from "@/utils/action/source-forms";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import { tileLabelFor, type TodayController } from "./today-controller";
import { TodayMasthead } from "./today-masthead";

type TodayRegionProps = {
  today: TodayController;
  /** The day's celebration: the track on the day just kept, mint, and the
   *  plaque and pills in the slot the card left — played into from the
   *  landing (`cascade`), or at rest. */
  celebration?: { day: number; slot: ReactNode; cascade: boolean } | null;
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
        <TodayCelebrating
          today={today}
          day={celebration.day}
          slot={celebration.slot}
          cascade={celebration.cascade}
        />
      ) : (
        <Rollover done={today.kind === "done"}>
          <TodayBody today={today} />
        </Rollover>
      )}
    </AfterSkeleton>
  );
}

/**
 * `day-rollover`: Today is showing the day kept, and the day turns over (a
 * foreground check or a refetch). The kept group fades out over `dur-fast`,
 * ease-in, and the new day arrives behind it — its own arrival (`deal-in`)
 * starts `delay.deal` in, as the old group has gone. Reduce Motion: Fade,
 * `reduce.fade` out and in.
 *
 * Only the kept group carries the fade-out: nothing else leaves "done" but a
 * new day. The two groups overlap for the fade, so each fills the region.
 */
function Rollover({ done, children }: { done: boolean; children: ReactNode }) {
  const reduced = useReduceMotion();
  const [was, setWas] = useState(done);
  const [rolled, setRolled] = useState(false);
  // Render-phase latch: the new group must mount already knowing it rolled.
  if (was !== done) {
    setWas(done);
    setRolled(was);
  }
  const ms = reduced ? Motion.reduce.fade : Motion.duration.fast;
  return (
    <Animated.View
      key={done ? "done" : "open"}
      style={StyleSheet.absoluteFill}
      exiting={
        done
          ? FadeOut.duration(ms).easing(Motion.easing.in).reduceMotion(ReduceMotion.Never)
          : undefined
      }
      entering={
        rolled && !done
          ? FadeIn.delay(ms).duration(ms).reduceMotion(ReduceMotion.Never)
          : undefined
      }
    >
      {children}
    </Animated.View>
  );
}

/**
 * `celebrate-action` on Today: the masthead and the week track with the day
 * just kept mint and the streak one up, and the celebration in the card's
 * slot. A live completion plays the cascade into it from the landing
 * (`CascadeScope`); a recovery is at rest. The tiles take no presses:
 * nothing beneath a celebration is live.
 */
function TodayCelebrating({
  today,
  day,
  slot,
  cascade,
}: {
  today: TodayController;
  day: number;
  slot: ReactNode;
  cascade: boolean;
}) {
  const { copy } = today;
  const program = today.program;
  if (!program) return null;
  const weekCaption = fill(copy.weekCaption, { week: program.week, theme: program.weekTheme })
    .replace(/\s*·\s*$/, "");
  return (
    <CascadeScope
      play={cascade}
      dimensionId={today.dimension.id}
      streak={today.streak}
      footprint={today.stamp.cardSize}
    >
      {(c) => (
        <ScreenShell>
          <TodayMasthead
            day={day}
            programName={program.name}
            dayWord={copy.dayWord}
            streak={c.streakShown}
            streakUnit={copy.streakUnit}
            streakNew={cascade && (today.streak ?? 0) <= 1}
          >
            <WeekTrack
              day={day}
              keptToday
              totalDays={today.totalDays}
              caption={weekCaption}
              tileLabel={tileLabelFor(copy)}
              focusRef={c.tile}
              landing={c.clip.t}
              // In place, so the masthead keeps its height under the cascade,
              // but not live: nothing beneath a celebration is.
              onPressBoard={today.openBoard}
              boardDisabled
              boardLabel={boardLabelFor(today)}
            />
          </TodayMasthead>
          {slot}
        </ScreenShell>
      )}
    </CascadeScope>
  );
}

/** The Board piece's spoken name: "Board, week 2 of 4". */
function boardLabelFor(today: TodayController) {
  return (week: number, weeks: number) => fill(today.copy.boardA11y, { week, weeks });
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
    // Every week kept: the piece lights them all, and says the last.
    const weeks = Math.max(1, Math.ceil(today.totalDays / 5));
    return (
      <ScreenShell>
        <TodayMasthead
          day={today.day}
          programName={program.name}
          dayWord={copy.dayWord}
          streak={today.streak}
          streakUnit={copy.streakUnit}
          boardPiece={
            <BoardPiece
              week={weeks}
              weeks={weeks}
              allKept
              onPress={today.openBoard}
              disabled={today.busy}
              accessibilityLabel={fill(copy.boardA11y, { week: weeks, weeks })}
            />
          }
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
            onPressBoard={today.openBoard}
            boardDisabled={today.busy}
            boardLabel={boardLabelFor(today)}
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
            onPressBoard={today.openBoard}
            boardDisabled={today.busy}
            boardLabel={boardLabelFor(today)}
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

  // `first-run` and `active`: the deal. A new day is a new card, dealt afresh.
  return (
    <TodayActive
      key={today.day}
      today={today}
      programName={program.name}
      weekCaption={weekCaption}
    />
  );
}

/**
 * Today with the day's card on the table. On a new day-number the card is
 * dealt (`deal-in`): drawn from the deck at the top right, which gives and
 * counts down one, landing on its slot as the week track's tiles hop. On a
 * cold start the same day it fades in; on a resume it is simply there.
 */
function TodayActive({
  today,
  programName,
  weekCaption,
}: {
  today: TodayController;
  programName: string;
  weekCaption: string;
}) {
  const { copy } = today;
  const deal = useDeal(today.arrival);
  // Mark as done finishes the deal first: the stamp starts from the card at rest.
  // Only a press on this card: the count outlives it (it is the controller's),
  // and a new day's card must still be dealt.
  const presses = today.stamp.presses;
  const [pressesBefore] = useState(presses);
  const chrome = useChrome();
  const finishDeal = useEffectEvent(() => deal.skip());
  useEffect(() => {
    if (presses > pressesBefore) finishDeal();
  }, [presses, pressesBefore]);
  // The deal in flight makes Today busy: the Board piece waits for the card.
  const reportDeal = useEffectEvent((playing: boolean) => today.reportDeal(playing));
  const dealing = deal.playing;
  useEffect(() => {
    if (!dealing) return;
    reportDeal(true);
    return () => reportDeal(false);
  }, [dealing]);
  if (!today.action) return null;
  // Days left in the deck after today's — and today's too, until it is drawn.
  const left = Math.max(0, today.totalDays - today.day);
  const count = left + (today.arrival === "deal" && !deal.ticked ? 1 : 0);
  return (
    <ScreenShell
      flying={deal.playing}
      deck={
        <Deck
          count={count}
          label={copy.deckLabel}
          accessibilityLabel={fill(copy.deckA11yLabel, { count })}
          anchorRef={deal.deckRef}
          give={{ t: deal.t, at: deal.lead + Motion.deal.wind }}
        />
      }
    >
      <TodayMasthead
        day={today.day}
        programName={programName}
        dayWord={copy.dayWord}
        streak={today.streak}
        streakUnit={copy.streakUnit}
      >
        {/* The bridge's track and card land here on the hand-off (`table-flow`). */}
        <CarrySlot scope="today" name="track" render={() => null}>
          <WeekTrack
            day={today.day}
            keptToday={false}
            totalDays={today.totalDays}
            caption={weekCaption}
            tileLabel={tileLabelFor(copy)}
            onPressKept={today.openKept}
            // Only a new day-number rings today's tile (inside `day-arrival`).
            pulseToday={today.arrival === "deal" || today.arrival === "first-run"}
            hop={{ t: deal.t, at: deal.contact }}
            focusRef={today.stamp.tile}
            onPressBoard={today.openBoard}
            boardDisabled={today.busy}
            boardLabel={boardLabelFor(today)}
          />
        </CarrySlot>
      </TodayMasthead>
      <CarrySlot scope="today" name="card" render={() => null}>
      <StampedCard
        t={today.stamp.t}
        geom={today.stamp.geom}
        on={today.stamp.phase !== "idle" && !today.stamp.reduced}
        cardRef={today.stamp.card}
      >
      <DealtCard
        dimensionId={today.dimension.id}
        dimensionName={today.dimension.name}
        title={today.action.title}
        body={today.action.description}
        why={today.action.rationale}
        sources={sourcesLine(today.action.sources, {
          line: copy.sourcesLine,
          more: copy.sourcesMore,
        })}
        tags={actionTags(today.action, {
          minutesUnit: copy.minutesUnit,
          moments: copy.momentLabels,
          effort: chrome.effort,
        })}
        flipped={today.flipped}
        onFlip={today.flip}
        hintFront={copy.cardFlipHint}
        hintBack={copy.cardBackHint}
        deal={deal}
      />
      </StampedCard>
      </CarrySlot>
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
