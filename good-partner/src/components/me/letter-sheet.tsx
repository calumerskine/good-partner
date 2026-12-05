import { PostHogMaskView } from "posthog-react-native";
import type { ReactNode } from "react";
import { Sheet } from "@/components/sheet";
import { LetterPaper } from "@/components/ui/letter-paper";
import { useCopy } from "@/hooks/use-copy";

/**
 * The kept letter, read again (the lab's `sheet` `letter`): the paper carries the question, the day it was written
 * and who can read it, so the sheet has no header of its own. Opening it writes nothing: the letter was opened at
 * action 20 (S7's).
 */
export function LetterSheet({
  open,
  date,
  text,
  onClose,
}: {
  open: boolean;
  date: string;
  text: string;
  onClose(): void;
}): ReactNode {
  const sealed = useCopy().paywall.sealedLetter;
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={sealed.title}>
      <PostHogMaskView>
        <LetterPaper title={sealed.title} date={date} text={text} privacy={sealed.privacy} />
      </PostHogMaskView>
    </Sheet>
  );
}
