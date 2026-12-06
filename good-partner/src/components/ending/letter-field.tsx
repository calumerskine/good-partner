import { useEffect } from "react";
import { Platform, TextInput } from "react-native";
import { cancelAnimation, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { LEAN, STRAIGHTEN_MS } from "./motion";
import { NOTE_PAPER } from "./note-paper";
import { cutToLimit } from "./rules";
import { caretColors } from "@/theme/caret";
import { letterSpacingOf } from "@/theme/input-letters";

/**
 * The note's lean: `LEAN` at rest; picked up to write, it straightens to 0 over `STRAIGHTEN_MS` (ease-out), and
 * goes back on blur. Reduce Motion: it snaps. The caller turns the whole card by it, never the field alone: a
 * rotated `TextInput` misplaces its caret on Android, and the lean is 0 for as long as the field has focus.
 */
export function useNoteLean(straight: boolean): SharedValue<number> {
  const reduceMotion = useReduceMotion();
  const lean = useSharedValue<number>(straight ? 0 : LEAN);
  useEffect(() => {
    const to = straight ? 0 : LEAN;
    cancelAnimation(lean);
    lean.set(reduceMotion ? to : withTiming(to, { duration: STRAIGHTEN_MS, easing: Motion.easing.out }));
  }, [straight, reduceMotion, lean]);
  return lean;
}

/**
 * How far iOS sets a multiline `TextInput`'s words below where CSS (and the read-only letter's `Text`) sets them
 * at 19/34: it puts the whole extra leading above the glyphs, not half. Measured on the simulator, 6 below the
 * lab's baseline, the rules through the letters (iOS; unmeasured on Android). The field is drawn this much higher
 * (a transform, so the card keeps the lab's size).
 */
const INPUT_DROP = Platform.OS === "ios" ? 6 : 0;

/**
 * The letter's field: a multiline `TextInput` on the note card's lines, the words at 19/34 so each line sits on a
 * rule (`NOTE_PAPER`). It takes at most `limit` code points, grows with the words instead of scrolling inside the
 * card, has no placeholder and never focuses itself.
 *
 * Privacy: the letter is never logged; nothing here reports it anywhere.
 */
export function LetterField({
  value,
  onChange,
  limit,
  editable,
  onFocusChange,
  accessibilityLabel,
}: {
  value: string;
  onChange(value: string): void;
  limit: number;
  editable: boolean;
  onFocusChange(focused: boolean): void;
  accessibilityLabel: string;
}) {
  // The card's minimum, less its own padding and outline: the field fills it, so a tap anywhere on the paper writes.
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const minHeight = NOTE_PAPER.minHeight - NOTE_PAPER.padTop - NOTE_PAPER.padBottom - 2 * NOTE_PAPER.border;
  return (
    <TextInput
      {...caretColors(Colors[scheme])}
      multiline
      scrollEnabled={false}
      textAlignVertical="top"
      value={value}
      onChangeText={(v) => onChange(cutToLimit(v, limit))}
      editable={editable}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      accessibilityLabel={accessibilityLabel}
      className="font-gabarito-medium text-content dark:text-content-dark"
      // As a style: on Android a `TextInput`'s own padding beats the classes, and the words must start on the
      // first rule.
      style={{
        fontSize: NOTE_PAPER.font,
        lineHeight: NOTE_PAPER.line,
        minHeight,
        padding: 0,
        includeFontPadding: false,
        ...letterSpacingOf(),
        transform: [{ translateY: -INPUT_DROP }],
      }}
    />
  );
}
