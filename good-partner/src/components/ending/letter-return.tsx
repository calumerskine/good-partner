import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";

/** S7's letter coming back at the end of a program. Stub until S7. */
export function LetterReturn({ onContinue }: { onContinue(): void }): ReactNode {
  return (
    <FullScreenFrame night>
      <StubLabel
        name="letter-return"
        buttons={[{ label: "Continue", onPress: onContinue, testID: "stub-letter-continue" }]}
      />
    </FullScreenFrame>
  );
}
