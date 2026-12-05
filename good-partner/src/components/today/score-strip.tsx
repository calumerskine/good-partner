import { View } from "react-native";
import { Card } from "@/components/ui/card";
import { ScoreDelta } from "@/components/ui/score-delta";
import { Spider } from "@/components/ui/spider";
import type { DimensionId, Scores } from "@/types/domain";
import { TodayMotion } from "./motion";

/**
 * Done's score (07 §4.10 item 3, ledge.css `.scorestrip`): the small chart, the action's point stepping from where it
 * was to where it is now, and beside it the dimension and the delta. Both play when the Feedback closes.
 */
export function ScoreStrip({
  dimensions,
  scores,
  dimension,
  name,
  step,
  play,
  label,
}: {
  dimensions: { id: DimensionId; name: string }[];
  scores: Scores;
  dimension: DimensionId;
  name: string;
  step: { from: number; to: number };
  play: boolean;
  label: string;
}) {
  return (
    <Card className="flex-row items-center gap-[16px] px-[16px] py-[12px]">
      <Spider
        dimensions={dimensions}
        scores={scores}
        size={92}
        labels={false}
        step={{ dimension, from: step.from, to: step.to }}
        active={play}
        delay={TodayMotion.score.spider}
        accessibilityLabel={label}
      />
      <View
        className="shrink"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <ScoreDelta
          name={name}
          from={step.from}
          to={step.to}
          tone="success"
          play={play}
          delay={TodayMotion.score.delta}
        />
      </View>
    </Card>
  );
}
