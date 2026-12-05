import { PostHogMaskView } from "posthog-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, View } from "react-native";
import { Sheet } from "@/components/sheet";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { DimensionToken } from "@/components/ui/dimension-token";
import { LinedField } from "@/components/ui/lined-field";
import { MetaRow } from "@/components/ui/meta-row";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { gaps } from "@/constants/copy-gaps/program";
import { useActions } from "@/hooks/use-actions";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useLoop } from "@/hooks/use-loop";
import { useLoopActions } from "@/hooks/use-loop-actions";
import { usePrograms } from "@/hooks/use-programs";
import { actionMeta, stageTitle } from "@/utils/content/format";
import { fill } from "@/utils/fill";
import { TextAction } from "@/components/ui/text-action";
import { doneActionView, noteChange, type DoneActionView } from "./done-action";

type Target = { runId: string; slot: number } | null;

/**
 * A done action, read again (D §9, the lab's `sheetFor` `action` and `note`): mounted once by the home scene
 * in the overlay, opened by a done tile on Today or the program screen. Works for a slot of any run in
 * `useLoop()`'s `run` or `history`; a null target or data not yet in the cache keeps it closed.
 */
export function DoneActionSheet({
  target,
  onClose,
}: {
  target: Target;
  onClose(): void;
}): ReactNode {
  return (
    <DoneActionPanel target={target} onClose={onClose} startWriting={false} />
  );
}

/**
 * The sheet with its first mode chosen: the gallery opens it writing. Not a contract: the shell mounts
 * `DoneActionSheet`.
 */
export function DoneActionPanel({
  target,
  onClose,
  startWriting,
}: {
  target: Target;
  onClose(): void;
  startWriting: boolean;
}): ReactNode {
  const loop = useLoop();
  const actions = useActions();
  const programs = usePrograms();
  const { saveNote } = useLoopActions();
  const copy = useCopy();

  // The last target that was not null, so the content stays while the sheet animates out. A new target
  // starts in reading.
  const [held, setHeld] = useState<Target>(target);
  const [seen, setSeen] = useState<Target>(target);
  const [writing, setWriting] = useState(startWriting);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  if (target !== seen) {
    setSeen(target);
    if (target !== null) {
      setHeld(target);
      setWriting(false);
      setFailed(false);
    }
  }

  const view = doneActionView({
    target: held,
    runs: loop.run ? [loop.run, ...loop.history] : loop.history,
    actions: actions.data,
    programs: programs.data,
  });

  // A target the data cannot draw, once the data is in (an action retired from the dataset after it was
  // done): the sheet stays closed (§4.6), and the nav's target is cleared so nothing waits on a sheet that
  // never opens (the soft offer reads it as a sheet up).
  const unresolvable =
    target !== null &&
    view === null &&
    loop.status === "ready" &&
    actions.data !== undefined &&
    programs.data !== undefined;
  useEffect(() => {
    if (unresolvable) onClose();
  }, [unresolvable, onClose]);

  // Screen-reader focus goes back to the header when writing ends.
  const headerRef = useRef<View>(null);
  const wasWriting = useRef(writing);
  useEffect(() => {
    if (!writing && wasWriting.current && headerRef.current)
      AccessibilityInfo.sendAccessibilityEvent(headerRef.current, "focus");
    wasWriting.current = writing;
  }, [writing]);

  const save = async (typed: string) => {
    if (!view) return;
    const change = noteChange(
      view.completion.note,
      typed,
      copy.today.feedback.noteLimit,
    );
    if (!change.save) {
      setWriting(false);
      return;
    }
    setSaving(true);
    setFailed(false);
    try {
      await saveNote(view.completion.id, change.value);
      setWriting(false);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={target !== null && view !== null}
      onClose={onClose}
      accessibilityLabel={view?.action.title ?? ""}
      field={writing}
      locked={writing && saving}
    >
      {view === null ? null : writing ? (
        <NoteEditor view={view} saving={saving} failed={failed} onSave={save} />
      ) : (
        <Reading
          view={view}
          headerRef={headerRef}
          onWrite={() => setWriting(true)}
        />
      )}
    </Sheet>
  );
}

/** Room on the right of a sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

function Reading({
  view,
  headerRef,
  onWrite,
}: {
  view: DoneActionView;
  headerRef: React.RefObject<View | null>;
  onWrite(): void;
}) {
  const copy = useCopy();
  const config = useAppConfig();
  const { action, completion, stage, theme, total } = view;
  const fb = copy.today.feedback;
  const reaction = action.feedbackType === "reaction";
  const options: { value: string; label: string }[] = reaction
    ? fb.reactionOptions
    : fb.feelingOptions;
  const answer =
    options.find((o) => o.value === completion.feedback)?.label ?? fb.noAnswer;
  const dimension =
    config.data?.dimensions.find((d) => d.id === action.dimension)?.name ?? "";
  const sub = fill(gaps.doneActionSub, {
    number: fill(copy.today.position.actionNumber, {
      n: completion.slot,
      total,
    }),
    stage: stageTitle(copy, stage, theme),
  });

  return (
    <>
      {/* One element to the reader (title and sub), so focus can come back to it. */}
      <View
        ref={headerRef}
        accessible
        accessibilityRole="header"
        className={CLEAR_OF_CLOSE}
      >
        <SheetHeader title={action.title} sub={sub} />
      </View>
      <View className="gap-[16px]">
        <MetaRow
          text={actionMeta(copy, action)}
          intensity={action.intensity}
          intensityLabel={copy.chrome.effortLabels[action.intensity]}
        />
        <ThemedText type="body">{action.description}</ThemedText>

        <View className="gap-[4px] rounded-[16px] bg-canvas p-[14px] dark:bg-canvas-dark">
          <ThemedText type="meta">
            {reaction ? fb.reactionQuestion : fb.feelingQuestion}
          </ThemedText>
          <ThemedText type="label">{answer}</ThemedText>
        </View>

        <View className="gap-[4px] rounded-[16px] bg-canvas p-[14px] dark:bg-canvas-dark">
          <View className="flex-row items-center justify-between gap-[12px]">
            <ThemedText type="meta">{fb.yourNote}</ThemedText>
            <TextAction onPress={onWrite}>
              {completion.note ? fb.editNote : fb.addNote}
            </TextAction>
          </View>
          {completion.note ? (
            <PostHogMaskView>
              <ThemedText type="body">{completion.note}</ThemedText>
            </PostHogMaskView>
          ) : null}
        </View>

        <View className="gap-[8px]">
          <View className="flex-row items-center gap-[10px]">
            <DimensionToken dimensionId={action.dimension} size={28} />
            <ThemedText type="meta" className="shrink">
              {fill(gaps.whyLine, {
                label: copy.today.programScreen.whyLabel,
                dimension,
              })}
            </ThemedText>
          </View>
          <ThemedText type="body">{action.rationale}</ThemedText>
        </View>
      </View>
    </>
  );
}

/** Writing the note, in the same sheet. Holds its own text, so a keystroke redraws only the field. */
function NoteEditor({
  view,
  saving,
  failed,
  onSave,
}: {
  view: DoneActionView;
  saving: boolean;
  failed: boolean;
  onSave(text: string): void;
}) {
  const fb = useCopy().today.feedback;
  const [text, setText] = useState(view.completion.note ?? "");
  const title = view.completion.note ? fb.yourNote : fb.addNote;
  return (
    <>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={title} />
      </View>
      <View className="gap-[4px]">
        <PostHogMaskView>
          <LinedField
            value={text}
            onChange={setText}
            placeholder={
              view.action.feedbackType === "reaction"
                ? fb.notePromptReaction
                : fb.notePromptFeeling
            }
            limit={fb.noteLimit}
            accessibilityLabel={title}
            size="sheet"
            autoFocus
          />
        </PostHogMaskView>
        <ThemedText type="meta">{fb.notePrivacy}</ThemedText>
      </View>
      {failed ? <Notice text={gaps.noteSaveFailed} /> : null}
      <Button onPress={() => onSave(text)} loading={saving} haptic="press">
        {fb.noteSave}
      </Button>
    </>
  );
}
