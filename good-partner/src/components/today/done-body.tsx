import { useEffect, type RefObject } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { Motion } from "@/constants/motion";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import type { Loop } from "@/hooks/use-loop";
import { fill } from "@/utils/fill";
import { clock } from "@/utils/loop/time";
import type { TodayView } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import type { CompletionRow } from "@/utils/supabase/api/rows";
import { DoneCard, type DoneBeat } from "./done-card";
import { NextLine } from "./next-line";
import { ScoreStrip } from "./score-strip";
import { TodayLayout } from "./layout";
import { stepFor } from "./score-step";
import { StageMoment } from "./stage-moment";
import { doneBlocks, tailItems } from "./today-screen";
import type { TodayFlow } from "./use-today-flow";

export type DoneView = Extract<TodayView, { kind: "done" }>;

/**
 * Done (07 §4.10, round 4 §3), under the header, top to bottom with no footer: the Done card, the score (the stage
 * moment at 5, 10 and 15), the note when there is one, tomorrow's line, then the button section resting at the bottom.
 * During the beat everything after the card waits, unseen, until the Feedback closes, then rises and the score steps.
 */
export function DoneContent({
  loop,
  view,
  action,
  completion,
  flow,
  beat,
  revealed,
  onOneMore,
  focusRef,
}: {
  loop: Loop;
  view: DoneView;
  action: Action | null;
  completion: CompletionRow | null;
  flow: TodayFlow;
  beat: DoneBeat | null;
  revealed: boolean;
  onOneMore(): void;
  /** Where focus goes when the Feedback closes. */
  focusRef?: RefObject<View | null>;
}) {
  const copy = useCopy();
  const t = copy.today;
  const config = useAppConfig();
  const shown = useSharedValue(revealed ? 1 : 0);
  useEffect(() => {
    shown.set(
      withTiming(revealed ? 1 : 0, {
        duration: revealed ? Motion.duration.base : 0,
        easing: Motion.easing.out,
      }),
    );
  }, [revealed, shown]);
  const rest = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * Motion.distance.rise }],
  }));

  const hasNote = Boolean(completion?.note);
  const blocks = doneBlocks({
    slot: view.slot,
    hasNote,
    nextSlot: view.nextSlot,
  });
  const dimensions =
    config.data?.dimensions.map((d) => ({ id: d.id, name: d.name })) ?? [];
  const dimension = action?.dimension ?? completion?.dimension ?? null;
  const dimensionName =
    config.data?.dimensions.find((d) => d.id === dimension)?.name ?? "";
  const doneInRun =
    loop.run?.completions.filter(
      (c) => c.dimension === dimension && c.slot <= view.slot,
    ).length ?? 0;
  const step =
    dimension && loop.startScores
      ? stepFor({
          start: loop.startScores[dimension],
          perAction: config.data?.scoreSteps.perAction ?? 1,
          doneInRun,
        })
      : null;
  const time = clock(loop.settings.morning);
  const tail = tailItems({
    notice: flow.notice !== null,
    canOneMore: view.canOneMore,
    hasNote,
  });

  return (
    <>
      <DoneCard
        status={t.states.doneStatus}
        line={completion?.celebrationLine ?? ""}
        title={action?.title ?? ""}
        beat={beat}
        focusRef={focusRef}
      />
      <Animated.View
        style={[{ flexGrow: 1, gap: TodayLayout.gap }, rest]}
        pointerEvents={revealed ? "auto" : "none"}
        accessibilityElementsHidden={!revealed}
        importantForAccessibility={revealed ? "auto" : "no-hide-descendants"}
      >
        {blocks.map((b) => {
          if (
            b === "score" &&
            step &&
            dimension &&
            loop.scores &&
            dimensions.length > 0
          )
            return (
              <ScoreStrip
                key={b}
                dimensions={dimensions}
                scores={loop.scores}
                dimension={dimension}
                name={dimensionName}
                step={step}
                play={revealed}
                label={fill(copy.today.states.scoreA11y, {
                  dimension: dimensionName,
                  from: step.from,
                  to: step.to,
                })}
              />
            );
          if (
            b === "stageMoment" &&
            step &&
            dimension &&
            loop.scores &&
            dimensions.length > 0
          )
            return (
              <StageMoment
                key={b}
                dimensions={dimensions}
                scores={loop.scores}
                ghost={loop.startScores}
                dimension={dimension}
                step={step}
                play={revealed}
                label={copy.today.states.chartA11y}
              />
            );
          if (b === "note" && completion?.note)
            return (
              <Card key={b} className="gap-[4px]">
                <View className="flex-row items-center justify-between">
                  <ThemedText
                    type="meta"
                    className="text-content-muted dark:text-content-muted-dark"
                  >
                    {t.feedback.yourNote}
                  </ThemedText>
                  <Link onPress={() => flow.note.open(completion)}>
                    {t.feedback.editNote}
                  </Link>
                </View>
                <ThemedText type="body">{completion.note}</ThemedText>
              </Card>
            );
          if (b === "nextLine")
            return (
              <NextLine
                key={b}
                template={t.nextCard.label}
                time={time}
                label={fill(t.nextCard.a11y, { time })}
                onPress={flow.openMorning}
              />
            );
          if (b === "tail")
            return (
              <View key={b} className="mt-auto gap-[8px]">
                {tail.map((item) =>
                  item === "notice" && flow.notice ? (
                    <Notice key={item} text={flow.notice} />
                  ) : item === "oneMore" ? (
                    <Button
                      key={item}
                      onPress={onOneMore}
                      intent="primary"
                      loading={flow.busy === "oneMore"}
                    >
                      {t.states.oneMoreToday}
                    </Button>
                  ) : item === "addNote" && completion ? (
                    <View key={item} className="items-center">
                      <Link
                        tone="quiet"
                        onPress={() => flow.note.open(completion)}
                      >
                        {t.feedback.addNote}
                      </Link>
                    </View>
                  ) : null,
                )}
              </View>
            );
          return null;
        })}
      </Animated.View>
    </>
  );
}
