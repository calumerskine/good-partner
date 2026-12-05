import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { Spider } from "@/components/ui/spider";
import type { Scores } from "@/types/domain";
import type { GraphPoint } from "./me-model";
import { ME_SPIDER_DELAY } from "./motion";

export type MeGraphProps = {
  title: string;
  points: GraphPoint[];
  gains: Partial<Scores>;
  ghost: Scores | null;
  ghostLabel: string;
  gainLabel: (n: number) => string;
  accessibilityLabel: string;
  /** The camera is on the tab and the data is ready. */
  arrived: boolean;
};

/**
 * Results' graph on today's scores (the lab's `graph`): once anything has moved, the quiz result is the dashed
 * outline with its legend, and each score that grew carries its gain in success green. It draws on the first arrival
 * of this mount only; later visits show it at rest (repeated motion stays quick).
 */
export function MeGraph({ title, points, gains, ghost, ghostLabel, gainLabel, accessibilityLabel, arrived }: MeGraphProps): ReactNode {
  // Latched: once the camera has landed here, the chart stays active, so leaving and coming back never replays.
  const [active, setActive] = useState(arrived);
  if (arrived && !active) setActive(true);
  const scores = Object.fromEntries(points.map((p) => [p.id, p.score])) as Scores;
  return (
    <Section label={title}>
      <Card className="items-center px-[8px] pb-[16px] pt-[14px]">
        <Spider
          dimensions={points.map((p) => ({ id: p.id, name: p.name }))}
          scores={scores}
          size={330}
          labels
          printed
          gains={gains}
          gainLabel={gainLabel}
          ghost={ghost}
          ghostLabel={ghost ? ghostLabel : undefined}
          draw
          active={active}
          delay={ME_SPIDER_DELAY}
          accessibilityLabel={accessibilityLabel}
        />
      </Card>
    </Section>
  );
}
