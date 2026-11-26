import { useEffect } from "react";
import { TextInput } from "react-native";
import {
  cancelAnimation,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { NOTE_PAPER } from "@/components/table/question-card";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";

const NOTE = Motion.note;
/** The card's outline, top and bottom. */
const EDGE = 2;

/**
 * The note's lean (§6.5 "Field focus"): `Motion.note.tilt` at rest; picked up
 * to write, it straightens to 0 over `straightenMs` (ease-out), and goes back
 * on blur. Reduce Motion: Snap. It turns the whole card (`QuestionCard`'s
 * `fold`), never the field alone: a rotated `TextInput` misplaces its caret on
 * Android, and the lean is 0 for as long as the field has focus.
 */
export function useNoteLean(straight: boolean): SharedValue<number> {
  const reduceMotion = useReduceMotion();
  const lean = useSharedValue<number>(straight ? 0 : NOTE.tilt);
  useEffect(() => {
    const to = straight ? 0 : NOTE.tilt;
    cancelAnimation(lean);
    lean.set(
      reduceMotion
        ? to
        : withTiming(to, { duration: NOTE.straightenMs, easing: Motion.easing.out }),
    );
  }, [straight, reduceMotion, lean]);
  return lean;
}

/**
 * The note's field (§4, §6.5): a multiline `TextInput` on the note card's
 * lines, the words at 19/34 so each line sits on a rule (`NOTE_PAPER`). It
 * takes at most `Motion.note.max` characters — the column's cap — and never
 * focuses itself, so the keyboard and the card's draw don't compete.
 * `compact` (a short screen or large type, §7) gives the card its smaller
 * minimum. Read-only once sealed (`editable`).
 *
 * Privacy: the note is never logged; nothing here reports it anywhere.
 */
export function NoteCard({
  value,
  onChange,
  placeholder,
  editable,
  onFocusChange,
  compact = false,
  accessibilityLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  editable: boolean;
  onFocusChange: (focused: boolean) => void;
  compact?: boolean;
  /** What a screen reader calls the field: the question. */
  accessibilityLabel?: string;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  // The card's minimum, less its own padding and outline: the field fills it,
  // so a tap anywhere on the paper writes.
  const card = compact ? NOTE_PAPER.compactMinHeight : NOTE_PAPER.minHeight;
  const minHeight = card - NOTE_PAPER.padTop - NOTE_PAPER.pad - 2 * EDGE;
  return (
    <TextInput
      multiline
      // Grows with the words instead of scrolling inside the card, so the
      // body's scroll is the only one.
      scrollEnabled={false}
      textAlignVertical="top"
      value={value}
      onChangeText={onChange}
      maxLength={NOTE.max}
      editable={editable}
      placeholder={placeholder}
      placeholderTextColor={Colors[scheme].contentMuted}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      accessibilityLabel={accessibilityLabel}
      className="font-gabarito-medium text-content dark:text-content-dark"
      // As a style, like `fieldInputStyle`: on Android a `TextInput`'s own
      // padding beats the classes, and the words must start on the first rule.
      style={{
        fontSize: NOTE_PAPER.font,
        lineHeight: NOTE_PAPER.line,
        minHeight,
        padding: 0,
        includeFontPadding: false,
      }}
    />
  );
}
