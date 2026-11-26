import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { useStepMotion, useStepSettled } from "@/components/onboarding/step-motion";
import { todayCopy } from "@/components/scenes/home/today-controller";
import { CarrySlot } from "@/components/stage/carry";
import { Deck, PROGRAM_SLOT } from "@/components/table/deck";
import { useDeal } from "@/components/table/use-deal";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { Card } from "@/components/ui/card";
import { DealtCard } from "@/components/ui/dealt-card";
import { DimensionLabel } from "@/components/ui/dimension-token";
import { InlineNotice } from "@/components/ui/inline-notice";
import { WeekTrack } from "@/components/ui/week-track";
import { Motion } from "@/constants/motion";
import { Copy } from "@/constants/copy";
import { useAction } from "@/hooks/use-action";
import { useChrome } from "@/hooks/use-app-config";
import { useLibrary } from "@/hooks/use-library";
import { useTodayPage } from "@/hooks/use-pages";
import { actionTags } from "@/utils/action/action-tags";
import { momentLabels } from "@/utils/action/moment-labels";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { assignProgramSwaps } from "@/utils/program/assign-swaps";
import { boardWeeks } from "@/utils/program/board-weeks";
import { computeCurrentDayInfo, DAYS_PER_WEEK } from "@/utils/program/compute-day";
import type { Program } from "@/utils/sanity/types/program";
import { toLivingSituation } from "@/utils/supabase/api/onboarding";
import { weakestTwo } from "@/utils/scoring/weakest";
import type { StepScreenProps } from "../step-types";

/**
 * The last onboarding screen, and the one press that writes `user_programs`.
 *
 * The quietest screen in the flow: the dimension it starts on, one line, the
 * week ahead with day 1 lit, the card itself — dealt from the program's deck
 * — why this card, and the whole program under it as the board. "Commit to
 * day 1" is the only `press` in onboarding.
 * Nothing is optimistic: a failed write leaves the user here with a notice,
 * and the card is only marked as dealt once every write has landed.
 */
export function BridgeStepScreen({
  step,
  dimensions,
  answers,
  onComplete,
  isFirst,
}: StepScreenProps) {
  const chrome = useChrome();
  // Today's page, for the moment words: the same cached query Today reads.
  const todayPage = useTodayPage();
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  const dimensionScores = answers.dimensionScores as Record<string, number> | undefined;
  const b = step._type === "bridgeStep" ? step : undefined;

  // Day 1's action, via the same helper Today uses — it owns the `action-`
  // prefix strip, and a second copy of that regex is a second thing to keep
  // in step.
  //
  // Day 1 may be swapped for where the player lives (spec §6.2): the enrolment
  // stored the swaps from the same cached library, so the bridge computes them
  // from it too and deals the card Today will hold. While that read is in
  // flight nothing is dealt (never a card that then changes); on an error or
  // with no situation, the authored card.
  const living = toLivingSituation((answers.living_situation as string | null) ?? null);
  const libraryQ = useLibrary({ enabled: !!selectedProgram && !!living });
  const swaps =
    selectedProgram && living && libraryQ.data
      ? assignProgramSwaps(selectedProgram, living, libraryQ.data)
      : null;
  const { data: action } = useAction(
    libraryQ.isLoading
      ? undefined
      : ((selectedProgram ? computeCurrentDayInfo(1, selectedProgram, swaps).actionId : null) ??
          undefined),
  );

  const [committing, setCommitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [flipped, setFlipped] = useState(false);

  // Day 1, drawn from the deck (`table-flow`: "day 1 is drawn from the top")
  // when the user arrived by moving forward, once the table has stopped on the
  // bridge; on a resume or a jump it fades in. Off the wizard (the gallery) it
  // is simply there.
  const motion = useStepMotion();
  const settled = useStepSettled();
  const deal = useDeal(
    motion === null ? "none" : motion.arrival === "advance" ? "deal" : "fade",
    settled,
  );

  // The heading may already end in punctuation; never print "..".
  const failure = `${chrome.genericError.heading.replace(/[.!?…]+$/, "")}. ${chrome.genericError.body}`;

  const handleCommit = async () => {
    if (committing) return;
    setCommitting(true);
    setFailed(false);
    try {
      await onComplete();
      // Not cleared on success: the wizard leaves this step.
    } catch {
      setCommitting(false);
      setFailed(true);
      haptics.warn();
      AccessibilityInfo.announceForAccessibility(failure);
    }
  };

  // Every hook runs before the early return below. The back icon goes while
  // the commit is in flight: the write is already on its way.
  useStepHud({
    showBack: !isFirst && !committing,
    showTray: false,
    night: false,
    footer: b
      ? {
          label: b.controlsConfig?.ctaLabel || b.ctaLabel || Copy.bridge.ctaLabel,
          state: committing ? "loading" : "ready",
          haptic: "press",
          onPress: () => void handleCommit(),
        }
      : null,
  });

  if (!b) return null;

  // The board's words are Today's: the same board, before anything is kept.
  const board = todayCopy(todayPage.data ?? undefined);

  const weakest = dimensionScores ? weakestTwo(dimensionScores, dimensions)[0] : undefined;
  const weeks = selectedProgram?.weeks.length ?? 0;
  const days = weeks * DAYS_PER_WEEK;
  const vars = {
    dimension: weakest?.name ?? "",
    score: weakest?.score ?? 0,
    program: selectedProgram?.name ?? "",
    days,
    weeks,
    week: 1,
    minutes: action?.estimatedMinutes ?? 0,
    action: action?.title ?? "",
  };
  const cardDimension = action?.primaryDimensionTag ?? weakest?.id ?? null;
  const cardDimensionName =
    dimensions.find((d) => d.id === cardDimension)?.name ?? "";
  // The same tag line Today's card prints, so the card that flies there is the
  // card that lands.
  const tags = action
    ? actionTags(action, {
        minutesUnit: b.minutesUnit ?? Copy.bridge.minutesUnit,
        moments: momentLabels(todayPage.data ?? undefined),
        effort: chrome.effort,
      })
    : undefined;
  // The card on its own, as it flies to Today.
  const card = action ? (
    <DealtCard
      dimensionId={cardDimension}
      dimensionName={cardDimensionName}
      title={action.title}
      body={action.description}
      why={action.rationale}
      tags={tags}
      flipped={flipped}
      onFlip={() => {}}
      hintFront={b.cardFlipHint ?? Copy.bridge.cardFlipHint}
      hintBack={b.cardBackHint ?? Copy.bridge.cardBackHint}
    />
  ) : null;
  const left = Math.max(0, days - 1);
  // The deck counts the card still in it until the deal takes it.
  const count = left + (motion?.arrival === "advance" && !deal.ticked ? 1 : 0);
  const trackLabel = (day: number, state: string) =>
    fill(
      state === "today"
        ? (b.todayTileLabel ?? Copy.bridge.todayTileLabel)
        : (b.tileLabel ?? Copy.bridge.tileLabel),
      { day },
    );

  return (
    <ScreenShell
      flying={deal.playing}
      deck={
        days > 0 ? (
          // No count: the board under the card says how long the program is.
          <Deck
            count={count}
            anchorRef={deal.deckRef}
            give={{ t: deal.t, at: deal.lead + Motion.deal.wind }}
            slot={PROGRAM_SLOT}
          />
        ) : undefined
      }
    >
      <Rise index={0}>
        <View className="gap-[12px]">
          {weakest ? (
            <DimensionLabel
              dimensionId={weakest.id}
              name={fill(b.contextLabel ?? Copy.bridge.contextLabel, vars)}
            />
          ) : null}
          <ThemedText type="display" accessibilityRole="header">
            {fill(b.title || Copy.bridge.title, vars)}
          </ThemedText>
        </View>
      </Rise>

      {selectedProgram && days > 0 ? (
        <Rise index={1}>
          {/* Day 1 lit, nothing kept: the first thing Today does is put a mark
              on a track the user has already held. The tiles alone are carried
              to Today's with the card on the hand-off (`table-flow`): Today
              draws its own caption row under them. */}
          <WeekTrack
            day={1}
            keptToday={false}
            totalDays={days}
            tileLabel={trackLabel}
            hop={{ t: deal.t, at: deal.contact }}
            tilesSlot={(tiles) => (
              <CarrySlot
                scope="bridge"
                name="track"
                render={() => (
                  <WeekTrack day={1} keptToday={false} totalDays={days} tileLabel={trackLabel} />
                )}
              >
                {tiles}
              </CarrySlot>
            )}
          />
        </Rise>
      ) : null}

      {/* Nothing in its place while the action loads — a spinner under a
          commit button would flicker a loading state at the worst moment. */}
      {action ? (
        <Rise index={3}>
          <CarrySlot scope="bridge" name="card" render={() => card}>
          <DealtCard
            deal={deal}
            dimensionId={cardDimension}
            dimensionName={cardDimensionName}
            title={action.title}
            body={action.description}
            why={action.rationale}
            tags={tags}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            hintFront={b.cardFlipHint ?? Copy.bridge.cardFlipHint}
            hintBack={b.cardBackHint ?? Copy.bridge.cardBackHint}
          />
          </CarrySlot>
        </Rise>
      ) : null}

      {/* Under the card, not above it: day 1 is dealt into the first screen
          (`table-flow`: title, track, card), not behind the footer. */}
      {/* Gated on `action` as well as the scores: the authored sentence ends
          in "day one is {minutes} minutes", and an unresolved action would
          print "0 minutes". The card and its reason arrive together. */}
      {weakest && selectedProgram && action ? (
        <Rise index={4}>
          <Card className="gap-[4px]">
            <ThemedText type="label">{b.insightLabel ?? Copy.bridge.insightLabel}</ThemedText>
            <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
              {fill(b.insight ?? Copy.bridge.insight, vars)}
            </ThemedText>
          </Card>
        </Rise>
      ) : null}

      {/* The whole program, last: each week's theme over its five tiles, day 1
          lit. Nothing on it presses — the weeks ahead are plain lines, not
          Today's chips. */}
      {selectedProgram && days > 0 && action ? (
        <Rise index={5}>
          <View className="gap-[12px]">
            <View className="gap-[2px]">
              <ThemedText
                type="overline"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {board.boardTitle}
              </ThemedText>
              <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
                {fill(board.boardMeta, { weeks, days })}
              </ThemedText>
            </View>
            <Board
              day={1}
              keptToday={false}
              totalDays={days}
              tileLabel={trackLabel}
              weekLabel={(week) => fill(board.boardWeekLabel, { week })}
              weeks={boardWeeks(selectedProgram, 1, false, [])}
              weekLines={{
                nowLabel: board.nowLabel,
                checkInLabel: board.checkInRow,
                futureLabel: (w) =>
                  fill(board.futureWeekA11y, { week: w.week, theme: w.theme, day: w.firstDay }),
                futureDay: (w) => fill(board.historyRowLabel, { day: w.firstDay }),
              }}
            />
          </View>
        </Rise>
      ) : null}

      {failed ? <InlineNotice message={failure} /> : null}
    </ScreenShell>
  );
}
