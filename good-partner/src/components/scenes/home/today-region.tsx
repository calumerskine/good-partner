import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { Rise, RiseOnCue, RiseSettled, useOnArrivalTouch } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { CascadeScope } from "@/components/table/cascade";
import { SideDeckBlock } from "@/components/table/side-deck";
import { StampedCard } from "@/components/table/stamp";
import { useDeal } from "@/components/table/use-deal";
import { Board } from "@/components/ui/board";
import { CheckInOffer } from "@/components/ui/check-in-offer";
import { useOptionalStage } from "@/components/stage/stage";
import { Button } from "@/components/ui/button";
import { DealtCard } from "@/components/ui/dealt-card";
import { InlineNotice } from "@/components/ui/inline-notice";
import { KeptCard } from "@/components/ui/kept-card";
import { TomorrowCard } from "@/components/ui/tomorrow-card";
import { AfterSkeleton, Skeleton, SkeletonGroup, useLoadHandoff } from "@/components/ui/skeleton";
import { BoardPiece, WeekTrack } from "@/components/ui/week-track";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { actionTags } from "@/utils/action/action-tags";
import { sourcesLine } from "@/utils/action/source-forms";
import { tomorrowA11y } from "@/utils/program/tomorrow";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import type { CheckInOffer as Offer } from "@/utils/scoring/check-in";
import { tileLabelFor, type TodayController } from "./today-controller";
import { TodayMasthead } from "./today-masthead";

type TodayRegionProps = {
  today: TodayController;
  /** The day's celebration: the track on the day just kept, mint, and the
   *  plaque and pills in the slot the card left — played into from the
   *  landing (`cascade`), or at rest. */
  celebration?: { day: number; slot: ReactNode; cascade: boolean } | null;
  /** A check-in offer's button: the check-in plays here, on Today. */
  onCheckIn: (offer: Offer) => void;
  /** Today is arriving from onboarding: the open day's blocks rise in order.
   *  Anywhere else it is in place. */
  fresh?: boolean;
  /** Called once by the open day's Today that mounted `fresh`: the arrival is
   *  spent, so nothing mounted afterwards rises. */
  onArrived?: () => void;
};

/**
 * Today's region. Draws what the controller (held by the home scene) says,
 * one component per kind; the footer button and the kept-day sheet are the
 * scene's, outside the camera. While the day's celebration plays, the card's
 * slot holds it instead.
 */
export function TodayRegion({
  today,
  celebration,
  onCheckIn,
  fresh = false,
  onArrived,
}: TodayRegionProps) {
  const loading = today.kind === "loading";
  const handoff = useLoadHandoff(loading);
  if (loading && !celebration) {
    return <TodayBody today={today} onCheckIn={onCheckIn} fresh={fresh} onArrived={onArrived} />;
  }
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
          <TodayBody today={today} onCheckIn={onCheckIn} fresh={fresh} onArrived={onArrived} />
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
              board={{ onPress: today.openBoard, disabled: true, label: boardLabelFor(today) }}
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
function TodayBody({
  today,
  onCheckIn,
  fresh,
  onArrived,
}: {
  today: TodayController;
  onCheckIn: (offer: Offer) => void;
  fresh: boolean;
  onArrived?: () => void;
}) {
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
      <ScreenShell footer={today.footer ? <TodayCta today={today} /> : undefined}>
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
      <ScreenShell footer={today.footer ? <TodayCta today={today} /> : undefined}>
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
      <ScreenShell footer={today.footer ? <TodayCta today={today} /> : undefined}>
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
        {/* Week 4's check-in, after the finale, until it is taken (spec §6.7). */}
        {today.checkIn.week4 ? (
          <TodayCheckInOffer today={today} offer={today.checkIn.week4} onCheckIn={onCheckIn} />
        ) : null}
      </ScreenShell>
    );
  }

  if (today.kind === "done") {
    return <TodayDone today={today} weekCaption={weekCaption} onCheckIn={onCheckIn} />;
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
            board={{ onPress: today.openBoard, disabled: today.busy, label: boardLabelFor(today) }}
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
      fresh={fresh}
      onArrived={onArrived}
    />
  );
}

/**
 * The done state (S4): the masthead, the kept card, then the blocks below it
 * in reading order — the week's check-in offer, tomorrow's card face
 * down, the side deck.
 *
 * Its arrival (spec §6.3) runs on one clock, `today.doneArrival`: T0 is Today
 * visible and uncovered after a celebration. The kept card rises at 0 and the
 * blocks present from 600, `stagger.base` apart, each a `content-rise` with no
 * flight; nothing changes on the deck, which isn't on the table here. A cold
 * launch, a re-open or a tab return finds it all at rest. A touch-down lands
 * every beat. The streak's roll (200) is the cascade's in this build: the
 * piece has its new number before Continue.
 *
 * On a week's last day the done state is drawn from the action's Continue,
 * as the camera drops to the board: the kept card is at rest from then on
 * (never an empty slot), and only the blocks wait for the pan back to land.
 * A block that arrives after T0 (tomorrow's action loading late) is simply
 * there, and once the arrival has landed everything is at rest.
 */
function TodayDone({
  today,
  weekCaption,
  onCheckIn,
}: {
  today: TodayController;
  weekCaption: string;
  onCheckIn: (offer: Offer) => void;
}) {
  const { copy } = today;
  const chrome = useChrome();
  const program = today.program;
  if (!program) return null;
  const { cue, at } = today.doneArrival;
  const tomorrow = today.tomorrow;
  const tags = tomorrow
    ? actionTags(tomorrow.action, {
        minutesUnit: copy.minutesUnit,
        moments: copy.momentLabels,
        effort: chrome.effort,
      })
    : null;
  const hasLine = today.history.some((row) => row.day === today.day && row.hasLine);
  const tomorrowDimension = tomorrow?.action.primaryDimensionTag ?? null;
  const tomorrowDimensionName = today.board.dimensionName(tomorrowDimension);
  return (
    <ScreenShell>
      <SettleOnTouch onTouch={today.doneArrival.settle} />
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
          tileLabel={tileLabelFor(copy)}
          onPressKept={today.openKept}
          board={{ onPress: today.openBoard, disabled: today.busy, label: boardLabelFor(today) }}
        />
      </TodayMasthead>
      <RiseOnCue cue={cue("kept")} at={at.kept}>
        <KeptCard
          title={copy.doneTodayHeading}
          body={fill(copy.doneTodayBody, { day: today.day + 1 })}
          line={{
            label: hasLine ? copy.yourLine : copy.addLine,
            // A line that exists is read in the sheet, with "Edit" there.
            onPress: () => (hasLine ? today.openKept(today.day) : today.openLine(today.day)),
            disabled: today.busy,
          }}
        />
      </RiseOnCue>
      {/* The week's check-in, on days 5, 10 and 15 (spec §6.7). */}
      {today.checkIn.today && at.offer !== undefined ? (
        <RiseOnCue cue={cue("offer")} at={at.offer}>
          <TodayCheckInOffer today={today} offer={today.checkIn.today} onCheckIn={onCheckIn} />
        </RiseOnCue>
      ) : null}
      {tomorrow && tags && at.tomorrow !== undefined ? (
        <RiseOnCue cue={cue("tomorrow")} at={at.tomorrow}>
          <TomorrowCard
            overline={
              tomorrow.overline === "last"
                ? copy.lastDayOverline
                : fill(copy.tomorrowOverline, { day: tomorrow.day })
            }
            band={
              tomorrow.newWeekTheme
                ? fill(copy.newWeekBand, { theme: tomorrow.newWeekTheme })
                : null
            }
            dimensionId={tomorrowDimension}
            dimensionName={tomorrowDimensionName}
            tags={tags}
            accessibilityLabel={tomorrowA11y(copy.tomorrowLabel, tomorrowDimensionName, tags.a11y)}
          />
        </RiseOnCue>
      ) : null}
      {/* The side deck (spec §6.5): last, and absent rather than an error. */}
      {today.sideDeck && at.sideDeck !== undefined ? (
        <RiseOnCue cue={cue("sideDeck")} at={at.sideDeck}>
          <SideDeckBlock
            deck={today.sideDeck}
            copy={copy}
            dimensionName={today.board.dimensionName}
          />
        </RiseOnCue>
      ) : null}
    </ScreenShell>
  );
}

/** A week's check-in offer on Today: the done state's block, or S5's week 4. */
function TodayCheckInOffer({
  today,
  offer,
  onCheckIn,
}: {
  today: TodayController;
  offer: Offer;
  onCheckIn: (offer: Offer) => void;
}) {
  const { checkIn } = today.copy;
  const name = today.board.dimensionName(offer.dimension);
  return (
    <CheckInOffer
      dimensionId={offer.dimension}
      title={fill(checkIn.title, { week: offer.week })}
      line={fill(checkIn.line, { dimension: name.toLowerCase() })}
      cta={checkIn.cta}
      disabled={today.busy}
      onPress={() => onCheckIn(offer)}
    />
  );
}

/** Inside the done state's `ArrivalScope`: a touch-down lands every beat, and
 *  the arrival settles so nothing mounted afterwards rises. Draws nothing. */
function SettleOnTouch({ onTouch }: { onTouch: () => void }) {
  useOnArrivalTouch(onTouch);
  return null;
}

/**
 * Today with the day's card on the table. On a new day-number the card is
 * dealt (`deal-in`): drawn from the deck at the top right, which gives and
 * counts down one, landing on its slot as the week track's tiles hop. On a
 * cold start the same day it fades in; on a resume it is simply there.
 *
 * Arriving from onboarding (`fresh`) there is no deal — day 1 was dealt on the
 * bridge — and the camera cut, so the blocks rise in reading order instead: the
 * masthead's numeral and streak, the week track, the card, the day's button,
 * Shuffle. A `Rise` reads its place once, at mount, and the first Today to
 * mount `fresh` reports it spent (`onArrived`), so any other mount of this (a
 * new day, a tab return, a relaunch) is in place.
 */
function TodayActive({
  today,
  programName,
  weekCaption,
  fresh,
  onArrived,
}: {
  today: TodayController;
  programName: string;
  weekCaption: string;
  fresh: boolean;
  onArrived?: () => void;
}) {
  const { copy } = today;
  const deal = useDeal(today.arrival);
  // The arrival is this mount's: the blocks below read `fresh` once, as they
  // mount, so clearing it for the app does not cut theirs short.
  const [arrivedFresh] = useState(fresh);
  const arrived = useEffectEvent(() => onArrived?.());
  useEffect(() => {
    if (arrivedFresh) arrived();
  }, [arrivedFresh]);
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
        // No count: the deck thins as the days go, and the board says how many.
        <Deck
          count={count}
          anchorRef={deal.deckRef}
          give={{ t: deal.t, at: deal.lead + Motion.deal.wind }}
        />
      }
    >
      <RiseSettled settled={!fresh}>
        <TodayMasthead
          day={today.day}
          programName={programName}
          dayWord={copy.dayWord}
          streak={today.streak}
          streakUnit={copy.streakUnit}
          arrive
        >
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
            board={{ onPress: today.openBoard, disabled: today.busy, label: boardLabelFor(today) }}
          />
        </TodayMasthead>
        <Rise index={2}>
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
              swapNote={today.swapNote ?? undefined}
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
        </Rise>
        {today.footer ? (
          <Rise index={3}>
            <View className="gap-[12px]">
              <TodayCta today={today} />
            </View>
          </Rise>
        ) : null}
        {today.shuffle ? (
          <Rise index={4}>
            <ShuffleButton shuffle={today.shuffle} />
          </Rise>
        ) : null}
      </RiseSettled>
    </ScreenShell>
  );
}

/**
 * "Shuffle", under the card: opens the picker of the week's later cards. A
 * quiet pill, never louder than the day's button.
 */
function ShuffleButton({ shuffle }: { shuffle: NonNullable<TodayController["shuffle"]> }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: shuffle.disabled }}
        disabled={shuffle.disabled}
        onPressIn={() => haptics.tap()}
        onPress={shuffle.open}
        hitSlop={8}
        className={cn(
          "flex-row items-center gap-[8px] rounded-full border-[2px] border-border-strong px-[16px] py-[8px] active:opacity-60 dark:border-border-strong-dark",
          shuffle.disabled && "opacity-50",
        )}
      >
        <Icon name="shuffle" size={18} color={Colors[scheme].contentMuted} />
        <ThemedText type="label" className="text-content-muted dark:text-content-muted-dark">
          {shuffle.label}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/**
 * Today's one button — "Mark day 1 done", "Mark as done", or a state's way on —
 * with the notice of a failed write or retry above it. On the open day it sits
 * in the content under the card and scrolls with it; the other states pin it
 * under the scroll area (`ScreenShell`'s `footer`). In the region rather than
 * the HUD, so it pans with the table and Today's scroll view keeps its size on
 * a tab move, whether the button is in its content (the open day) or pinned
 * under it. A press ends any camera move first, as a HUD press does.
 */
function TodayCta({ today }: { today: TodayController }) {
  const stage = useOptionalStage();
  const footer = today.footer;
  if (!footer) return null;
  return (
    <>
      {today.notice ? <InlineNotice message={today.notice} /> : null}
      <Button
        variant="filled"
        intent={today.footerIntent}
        loading={footer.state === "loading"}
        dimmed={footer.state === "dimmed"}
        haptic={footer.haptic ?? "tap"}
        onPress={() => {
          stage?.snap();
          footer.onPress();
        }}
      >
        {footer.label}
      </Button>
    </>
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
