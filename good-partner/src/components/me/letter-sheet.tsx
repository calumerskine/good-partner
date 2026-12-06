import { PostHogMaskView } from "posthog-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { LetterPaper } from "@/components/ui/letter-paper";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

/**
 * The kept letter, read again (the lab's `sheet` `letter`): the sheet's own header, the question as its title and
 * the day it was written under it, then the note card in the theme's card colour and who can read it. Opening it
 * writes nothing: the letter was opened at action 20 (S7's).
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
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={sealed.title} sub={date} />
      </View>
      <PostHogMaskView>
        <LetterPaper text={text} privacy={sealed.privacy} ground="sheet" />
      </PostHogMaskView>
    </Sheet>
  );
}
