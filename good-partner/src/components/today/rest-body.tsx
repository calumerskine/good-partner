import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spider } from "@/components/ui/spider";
import { gaps } from "@/constants/copy-gaps/today";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import type { Loop } from "@/hooks/use-loop";
import { fill } from "@/utils/fill";
import { daysTaken } from "@/utils/loop/position";
import type { DoneBeat } from "./done-card";
import { FinishedCard } from "./finished-card";
import type { TodayFlow } from "./use-today-flow";

/**
 * Today resting on a finished program (07 §4.12): the finished card, then the scores at 290 with where the program
 * started as the ghost, at rest. `beat` is the beat when action 20 has just been done here.
 */
export function RestContent({
  loop,
  beat,
  revealed = true,
}: {
  loop: Loop;
  /** False from Did it on action 20 until its Feedback closes: the chart waits, unseen (07 §4.9). */
  revealed?: boolean;
  beat?: DoneBeat | null;
}) {
  const copy = useCopy();
  const config = useAppConfig();
  const run = loop.run;
  const last = run?.completions.find((c) => c.slot === 20);
  const days = run
    ? daysTaken({
        programId: run.programId,
        enrolledOn: run.enrolledOn,
        sequence: [],
        completions: run.completions,
      })
    : null;
  const dimensions =
    config.data?.dimensions.map((d) => ({ id: d.id, name: d.name })) ?? [];
  return (
    <>
      <FinishedCard
        program={loop.program?.name ?? ""}
        line={last?.celebrationLine ?? ""}
        stats={fill(copy.today.celebrationLines.programEndStats, {
          n: 20,
          days: days ?? 20,
        })}
        beat={beat}
      />
      {revealed && loop.scores && dimensions.length > 0 ? (
        <Card className="items-center">
          <Spider
            dimensions={dimensions}
            scores={loop.scores}
            size={290}
            labels
            printed
            ghost={loop.startScores}
            accessibilityLabel={gaps.chartA11y}
          />
        </Card>
      ) : null}
    </>
  );
}

/** The rest state's one button: the next program, once the entitlements are known. */
export function RestFooter({ loop, flow }: { loop: Loop; flow: TodayFlow }) {
  const copy = useCopy();
  return (
    <Button
      onPress={flow.openEnding}
      intent="primary"
      disabled={loop.entitlements.loading}
    >
      {copy.today.locked.nextProgramCta}
    </Button>
  );
}
