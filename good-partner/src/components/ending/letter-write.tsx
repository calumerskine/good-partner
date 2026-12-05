import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useLetter } from "@/hooks/use-letter";

/** S7's sealed letter, written after the first purchase. Stub until S7: Skip records the ask, then hands back. */
export function LetterWrite({ onDone }: { onDone(): void }): ReactNode {
  const letter = useLetter();
  const skip = async () => {
    await letter.skip().catch(() => undefined);
    onDone();
  };
  return (
    <FullScreenFrame>
      <StubLabel name="letter-write" buttons={[{ label: "Skip", onPress: () => void skip(), testID: "stub-letter-skip" }]} />
    </FullScreenFrame>
  );
}
