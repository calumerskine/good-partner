import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { Deck } from "@/components/table/deck";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DealtCard } from "@/components/ui/dealt-card";
import { DimensionLabel } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { WeekTrack } from "@/components/ui/week-track";
import { Copy } from "@/constants/copy";
import { useAction } from "@/hooks/use-action";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { computeCurrentDayInfo, DAYS_PER_WEEK } from "@/utils/program/compute-day";
import type { Program } from "@/utils/sanity/types/program";
import { weakestTwo } from "@/utils/scoring/weakest";
import type { StepScreenProps } from "../step-types";

/** `inline-notice`: the write failed, said in place above the button that will retry it. */
function Notice({ message }: { message: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-center gap-[8px] rounded-[14px] border-[2px] border-danger bg-card px-[10px] py-[8px] dark:border-danger-dark dark:bg-card-dark"
    >
      <Icon name="warn" size={18} color={Colors[scheme].danger} />
      <ThemedText className="shrink text-[14px] leading-[20px] font-gabarito-medium text-danger dark:text-danger-dark">
        {message}
      </ThemedText>
    </View>
  );
}

/**
 * The last onboarding screen, and the one press that writes `user_programs`.
 *
 * The quietest screen in the flow: the dimension it starts on, one line, the
 * week ahead with day 1 lit, why this card, and the card itself — dealt from
 * the program's deck. "Commit to day 1" is the only `press` in onboarding.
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
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  const dimensionScores = answers.dimensionScores as Record<string, number> | undefined;
  const b = step._type === "bridgeStep" ? step : undefined;

  // Day 1's action, via the same helper Today uses — it owns the `action-`
  // prefix strip, and a second copy of that regex is a second thing to keep
  // in step.
  const { data: action } = useAction(
    (selectedProgram ? computeCurrentDayInfo(1, selectedProgram).actionId : null) ??
      undefined,
  );

  const [committing, setCommitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [flipped, setFlipped] = useState(false);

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
    showBar: false,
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
  const left = Math.max(0, days - 1);

  return (
    <ScreenShell
      deck={
        days > 0 ? (
          <Deck
            count={left}
            label={b.deckLabel ?? Copy.bridge.deckLabel}
            accessibilityLabel={fill(b.deckA11yLabel ?? Copy.bridge.deckA11yLabel, { count: left })}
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
              on a track the user has already held. */}
          <WeekTrack
            day={1}
            keptToday={false}
            totalDays={days}
            caption={fill(b.weekCaption ?? Copy.bridge.weekCaption, vars)}
            tileLabel={(day, state) =>
              fill(
                state === "today"
                  ? (b.todayTileLabel ?? Copy.bridge.todayTileLabel)
                  : (b.tileLabel ?? Copy.bridge.tileLabel),
                { day },
              )
            }
          />
        </Rise>
      ) : null}

      {/* Gated on `action` as well as the scores: the authored sentence ends
          in "day one is {minutes} minutes", and an unresolved action would
          print "0 minutes". The card and its reason arrive together. */}
      {weakest && selectedProgram && action ? (
        <Rise index={2}>
          <Card className="gap-[4px]">
            <ThemedText type="label">{b.insightLabel ?? Copy.bridge.insightLabel}</ThemedText>
            <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
              {fill(b.insight ?? Copy.bridge.insight, vars)}
            </ThemedText>
          </Card>
        </Rise>
      ) : null}

      {/* Nothing in its place while the action loads — a spinner under a
          commit button would flicker a loading state at the worst moment. */}
      {action ? (
        <Rise index={3}>
          <DealtCard
            dimensionId={cardDimension}
            dimensionName={cardDimensionName}
            title={action.title}
            body={action.description}
            why={action.rationale}
            minutes={action.estimatedMinutes}
            minutesUnit={b.minutesUnit ?? Copy.bridge.minutesUnit}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            hintFront={b.cardFlipHint ?? Copy.bridge.cardFlipHint}
            hintBack={b.cardBackHint ?? Copy.bridge.cardBackHint}
          />
        </Rise>
      ) : null}

      {failed ? <Notice message={failure} /> : null}
    </ScreenShell>
  );
}
