import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useMilestones } from "@/hooks/use-milestones";

/**
 * S7's program moment, after action 20. Stub until S7: Continue acknowledges the run's pending
 * `program_complete`, then hands back (a failed acknowledgement still hands back: the shell marks the moment seen
 * for this session).
 */
export function ProgramMoment({ runId, onContinue }: { runId: string; onContinue(): void }): ReactNode {
  const milestones = useMilestones();
  const next = async () => {
    const ids = milestones.pending.filter((e) => e.type === "program_complete" && e.runId === runId).map((e) => e.id);
    await milestones.acknowledge(ids).catch(() => undefined);
    onContinue();
  };
  return (
    <FullScreenFrame night>
      <StubLabel
        name="program-moment"
        buttons={[{ label: "Continue", onPress: () => void next(), testID: "stub-moment-continue" }]}
      />
    </FullScreenFrame>
  );
}
