import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { LinedField } from "@/components/ui/lined-field";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { PickRow } from "@/components/ui/pick-row";
import { SheetHeader } from "@/components/ui/sheet-header";
import { ThemedText } from "@/components/themed-text";
import { useCopy } from "@/hooks/use-copy";
import type { FeedbackType } from "@/types/domain";
import type { CompletionRow } from "@/utils/supabase/api/rows";
import type { TodayFlow } from "./use-today-flow";

/**
 * The Feedback after Did it (07 §4.10; the lab's `sheetFor` `feedback`): the question for the action's kind, its
 * answers as radio rows, then Add a note and Skip. An answer saves and closes, unless the note is open, where it only
 * selects; Save then writes the answer and the note. Skip, the scrim, the close icon, a drag and Android's back close it
 * with nothing more written. Locked while a save is out; a failed save stays in the sheet.
 */
export function FeedbackSheet({
  flow,
  completion,
  kind,
}: {
  flow: TodayFlow;
  completion: CompletionRow | null;
  kind: FeedbackType;
}) {
  const f = useCopy().today.feedback;
  const fb = flow.feedback;
  const reaction = kind === "reaction";
  const title = reaction ? f.reactionQuestion : f.feelingQuestion;
  const options = reaction ? f.reactionOptions : f.feelingOptions;
  const selected =
    fb.picked === undefined ? (completion?.feedback ?? null) : fb.picked;
  const busy = flow.busy === "save";
  return (
    <Sheet
      open={flow.sheet === "feedback" && completion !== null}
      onClose={fb.close}
      accessibilityLabel={title}
      field={fb.noteOpen}
      locked={busy}
    >
      <View className="gap-[16px]">
        <SheetHeader title={title} />
        <View className="gap-[10px]">
          {options.map((o) => (
            <PickRow
              key={o.value}
              kind="radio"
              label={o.label}
              selected={selected === o.value}
              disabled={busy}
              onPress={() => {
                if (completion) void fb.pick(completion, o.value);
              }}
            />
          ))}
        </View>
        {fb.noteOpen ? (
          <View className="gap-[10px]">
            <LinedField
              value={fb.note}
              onChange={fb.setNote}
              placeholder={
                reaction ? f.notePromptReaction : f.notePromptFeeling
              }
              limit={f.noteLimit}
              accessibilityLabel={f.addNote}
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
                if (completion) void fb.save(completion);
              }}
              intent="primary"
              loading={busy}
            >
              {f.noteSave}
            </Button>
          </View>
        ) : null}
        {flow.sheetError ? <Notice text={flow.sheetError} /> : null}
        <LinkRow>
          {fb.noteOpen ? null : (
            <Link
              tone="quiet"
              onPress={() => {
                if (!busy) fb.openNote();
              }}
            >
              {f.addNote}
            </Link>
          )}
          <Link
            tone="quiet"
            onPress={() => {
              if (!busy) fb.close();
            }}
          >
            {f.skip}
          </Link>
        </LinkRow>
      </View>
    </Sheet>
  );
}
