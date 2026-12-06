import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { LinedField } from "@/components/ui/lined-field";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";
import type { FeedbackType } from "@/types/domain";
import type { CompletionRow } from "@/utils/supabase/api/rows";
import type { TodayFlow } from "./use-today-flow";

/** The note on today's completion, from Done (07 §4.10; the lab's `note`): the lined field, the privacy line, Save. */
export function NoteSheet({
  flow,
  completion,
  kind,
}: {
  flow: TodayFlow;
  completion: CompletionRow | null;
  kind: FeedbackType;
}) {
  const f = useCopy().today.feedback;
  const title = completion?.note ? f.yourNote : f.addNote;
  const busy = flow.busy === "save";
  return (
    <Sheet
      open={flow.sheet === "note" && completion !== null}
      onClose={flow.close}
      accessibilityLabel={title}
      field
      locked={busy}
    >
      <View className="gap-[12px]">
        <SheetHeader title={title} />
        <LinedField
          value={flow.feedback.note}
          onChange={flow.feedback.setNote}
          placeholder={
            kind === "reaction" ? f.notePromptReaction : f.notePromptFeeling
          }
          limit={f.noteLimit}
          accessibilityLabel={title}
          size="sheet"
        />
        <ThemedText
          type="meta"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {f.notePrivacy}
        </ThemedText>
        <Button
          onPress={() => {
            if (completion) void flow.note.save(completion);
          }}
          intent="primary"
          loading={busy}
        >
          {f.noteSave}
        </Button>
        {flow.sheetError ? <Notice text={flow.sheetError} /> : null}
      </View>
    </Sheet>
  );
}
