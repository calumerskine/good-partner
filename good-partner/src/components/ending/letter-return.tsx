import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useLetter } from "@/hooks/use-letter";

/** S7's letter coming back at the end of a program. Stub until S7: Continue marks it opened, then hands back. */
export function LetterReturn({ onContinue }: { onContinue(): void }): ReactNode {
  const letter = useLetter();
  const next = async () => {
    await letter.markOpened().catch(() => undefined);
    onContinue();
  };
  return (
    <FullScreenFrame night>
      <StubLabel
        name="letter-return"
        buttons={[{ label: "Continue", onPress: () => void next(), testID: "stub-letter-continue" }]}
      />
    </FullScreenFrame>
  );
}
