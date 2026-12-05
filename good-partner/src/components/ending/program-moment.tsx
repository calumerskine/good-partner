import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";

/** S7's program moment, after action 20. Acknowledges the run's `program_complete`. Stub until S7. */
export function ProgramMoment({ runId, onContinue }: { runId: string; onContinue(): void }): ReactNode {
  void runId;
  return (
    <FullScreenFrame night>
      <StubLabel
        name="program-moment"
        buttons={[{ label: "Continue", onPress: onContinue, testID: "stub-moment-continue" }]}
      />
    </FullScreenFrame>
  );
}
