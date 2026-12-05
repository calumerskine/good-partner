import { Card } from "@/components/ui/card";
import { Spider } from "@/components/ui/spider";
import type { DimensionId, Scores } from "@/types/domain";

/**
 * The stage moment (07 §4.10a, slots 5, 10 and 15): in place of the strip, the whole chart at 290 with its names and
 * scores, where the program started as the ghost, drawn when the Feedback closes, the action's point stepping.
 */
export function StageMoment({
  dimensions,
  scores,
  ghost,
  dimension,
  step,
  play,
  label,
}: {
  dimensions: { id: DimensionId; name: string }[];
  scores: Scores;
  ghost: Scores | null;
  dimension: DimensionId;
  step: { from: number; to: number };
  play: boolean;
  label: string;
}) {
  return (
    <Card className="items-center gap-[6px] px-[12px] pb-[16px] pt-[14px]">
      <Spider
        dimensions={dimensions}
        scores={scores}
        size={290}
        labels
        printed
        ghost={ghost}
        draw
        step={{ dimension, from: step.from, to: step.to }}
        active={play}
        accessibilityLabel={label}
      />
    </Card>
  );
}
