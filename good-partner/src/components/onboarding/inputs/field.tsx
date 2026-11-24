import type { TextStyle } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

/**
 * The one text-field box in the app, used by the quiz's text and number fields
 * and the sign-up fields: card shape, no slab, 2px border always.
 *
 * The border is the state — a neutral outline at rest, the lavender face when
 * focused, danger when there is an error to show (the message goes under it,
 * see `FieldError`). Because the width never changes, nothing shifts when the
 * state does. Error wins over focus: a field you are still typing in keeps
 * saying what is wrong until it is fixed.
 *
 * 12 + 24 + 12 + the 4px of border = the 52px minimum, which lines a field up
 * with the 56px CTA under it. `face` is the one per-field difference: the
 * number field wants tabular figures.
 */
export function fieldClasses(
  state: { focused?: boolean; error?: boolean },
  face?: string,
) {
  return cn(
    "min-h-[52px] rounded-card border-[2px] bg-card px-[14px] py-[12px] dark:bg-card-dark",
    "font-gabarito text-[16px] leading-[24px] text-content dark:text-content-dark",
    state.error
      ? "border-danger dark:border-danger-dark"
      : state.focused
        ? "border-action-face dark:border-action-face-dark"
        : "border-card-ledge dark:border-card-ledge-dark",
    face,
  );
}

/**
 * The field's inset, as a style rather than classes. On Android a `TextInput`
 * brings its own default padding and the `px-` / `py-` classes did not win
 * against it (the text sat flush with the border); an explicit style does, and
 * it is the same 14 / 12 as the classes, so iOS is unchanged.
 * `includeFontPadding: false` drops the extra ascender space Android adds
 * above the text, so a single line centres in the box. Pass it as `style` on
 * every `TextInput` that wears `fieldClasses`.
 */
export const fieldInputStyle: TextStyle = {
  paddingHorizontal: 14,
  paddingVertical: 12,
  includeFontPadding: false,
};

/** Single-line fields also centre their text vertically on Android. */
export const fieldInputStyleSingle: TextStyle = {
  ...fieldInputStyle,
  textAlignVertical: "center",
};

/** The message under a field in error. Nothing at all without one. */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <ThemedText
      type="caption"
      role="alert"
      className="mt-[4px] text-danger dark:text-danger-dark"
    >
      {message}
    </ThemedText>
  );
}
