import { PostHogMaskView } from "posthog-react-native";
import { useState } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { fill } from "@/utils/fill";
import { linesLeft } from "@/utils/program/line";
import { Button } from "./button";
import { CardLine } from "./card-line";
import { Card } from "./card";
import { DimensionLabel, DimensionToken } from "./dimension-token";
import { Icon } from "./icon";
import { InlineNotice } from "./inline-notice";

/** A kept day's line, in the sheet (spec §6.4). */
export type KeptLine = {
  /** The line as saved, or null. */
  saved: string | null;
  /** Writing: the text the field opens with (the local draft, else the line). Null reads. */
  edit: { initial: string } | null;
  /** "Add a line" and "Edit" ignore presses while Today is busy. */
  inert: boolean;
  /** The save is in flight: Save is loading, and nothing else presses. */
  saving: boolean;
  /** The last save failed: the notice shows and the text stays. */
  failed: boolean;
  onEdit(): void;
  /** Every change, for the local draft. */
  onChange(text: string): void;
  onSave(text: string): void;
  onDelete(): void;
  copy: {
    add: string;
    your: string;
    edit: string;
    field: string;
    save: string;
    delete: string;
    /** "{n} left". */
    counter: string;
    failed: string;
  };
};

export type KeptDaySheetProps = {
  /** "Day 6 · Tue 18 Nov", already filled. */
  title: string;
  /** The kept action's title. */
  actionTitle: string;
  /** The action's dimension, or null for the neutral token. */
  dimensionId: string | null;
  /** The dimension's name; nothing is drawn for an empty one. */
  dimensionName: string;
  /** "How it felt". */
  feelLabel: string;
  /** The reflection the user chose, in words. Null leaves the row out. */
  feel: string | null;
  /** "Kept", beside the check at the foot. */
  keptLabel: string;
  /** "Why it works": heads the reason and its citations. */
  whyLabel: string;
  /** The action's reason it works. Absent or empty leaves it out. */
  why?: string;
  /** The full citations. Absent or empty leaves them out, and with no `why`
   *  the whole section. */
  sources?: string[];
  /** The day's line. Absent leaves the sheet read-only. */
  line?: KeptLine;
};

/**
 * What a kept day was (`keptSheet` in the reference): the day and its date,
 * the action's dimension token, its title and dimension, the reflection the
 * user chose and a "Kept" mark. Read-only, and drawn inside `Sheet`, which
 * owns the scrim, the grabber and the close button. Its content comes from the
 * cache on frame 0; there is no loading state (flows/today.md §3.5).
 */
export function KeptDaySheet({
  title,
  actionTitle,
  dimensionId,
  dimensionName,
  feelLabel,
  feel,
  keptLabel,
  whyLabel,
  why,
  sources,
  line,
}: KeptDaySheetProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const writing = !!line?.edit;
  return (
    <>
      {/* Clear of the close button the sheet pins to the top right. */}
      <ThemedText
        type="overline"
        accessibilityRole="header"
        className="min-h-[44px] pr-[56px] pt-[12px] text-content-muted dark:text-content-muted-dark"
      >
        {title}
      </ThemedText>
      <View className="flex-row items-start gap-[14px]">
        <DimensionToken dimensionId={dimensionId} size={44} />
        <View className="flex-1 gap-[4px]">
          <ThemedText type="heading">{actionTitle}</ThemedText>
          <DimensionLabel dimensionId={dimensionId} name={dimensionName} />
        </View>
      </View>
      {feel ? (
        <Card className="gap-[4px] bg-canvas dark:bg-canvas-dark">
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {feelLabel}
          </ThemedText>
          <ThemedText type="label">{feel}</ThemedText>
        </Card>
      ) : null}
      {line ? <KeptLineBlock line={line} /> : null}
      {/* Writing leaves the reason for the view: the field and Save stay above
          the keyboard on a short screen. */}
      {!writing && (why || sources?.length) ? (
        <View className="gap-[6px]">
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {whyLabel}
          </ThemedText>
          {why ? <ThemedText type="body">{why}</ThemedText> : null}
          {sources?.map((citation, i) => (
            <ThemedText
              key={`${i}:${citation}`}
              type="caption"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {citation}
            </ThemedText>
          ))}
        </View>
      ) : null}
      {writing ? null : (
        <View className="flex-row items-center gap-[6px]">
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="h-[18px] w-[18px] items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark"
          >
            <Icon name="check" size={12} color={Families.done[scheme].on} />
          </View>
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {keptLabel}
          </ThemedText>
        </View>
      )}
    </>
  );
}

/**
 * The line, in the sheet. Reading: the saved line on a card with "Edit", or
 * "Add a line" as a text button. Writing: the card line, the failure notice,
 * "Save" and, once a line exists, "Delete line" (no confirm). Nothing here
 * prompts anyone to write.
 */
function KeptLineBlock({ line }: { line: KeptLine }) {
  const { copy } = line;
  if (line.edit) return <LineEditor line={line} initial={line.edit.initial} />;
  if (line.saved) {
    return (
      <Card className="gap-[4px] bg-canvas dark:bg-canvas-dark">
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {copy.your}
        </ThemedText>
        {/* Session replay never sees a line (PostHog's mask view). */}
        <PostHogMaskView>
          <ThemedText type="body">{line.saved}</ThemedText>
        </PostHogMaskView>
        <Button
          variant="text"
          intent="neutral"
          disabled={line.inert}
          onPress={line.onEdit}
          className="w-auto self-start px-0"
        >
          {copy.edit}
        </Button>
      </Card>
    );
  }
  return (
    <Button
      variant="text"
      intent="neutral"
      disabled={line.inert}
      onPress={line.onEdit}
      className="w-auto self-start px-0"
    >
      {copy.add}
    </Button>
  );
}

/** The text is this component's own state: a keystroke redraws the field, not
 *  Today. Opened with the draft, so a retry or a reopen loses nothing. */
function LineEditor({ line, initial }: { line: KeptLine; initial: string }) {
  const { copy } = line;
  const [text, setText] = useState(initial);
  const left = linesLeft(text);
  return (
    <View className="gap-[12px]">
      <CardLine
        value={text}
        onChange={(next) => {
          setText(next);
          line.onChange(next);
        }}
        label={copy.field}
        counter={left === null ? null : fill(copy.counter, { n: left })}
        autoFocus
      />
      {line.failed ? <InlineNotice message={copy.failed} /> : null}
      <Button
        variant="filled"
        intent="primary"
        haptic="tap"
        loading={line.saving}
        onPress={() => line.onSave(text)}
      >
        {copy.save}
      </Button>
      {line.saved ? (
        <Button
          variant="text"
          intent="neutral"
          disabled={line.saving}
          onPress={line.onDelete}
        >
          {copy.delete}
        </Button>
      ) : null}
    </View>
  );
}
