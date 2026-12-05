import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";

/** S7's sealed letter, written after the first purchase. Stub until S7. */
export function LetterWrite({ onDone }: { onDone(): void }): ReactNode {
  return (
    <FullScreenFrame>
      <StubLabel name="letter-write" buttons={[{ label: "Skip", onPress: onDone, testID: "stub-letter-skip" }]} />
    </FullScreenFrame>
  );
}
