import { useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { InputAccessoryView, Platform, Pressable, TextInput, View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { caretColors } from "@/theme/caret";
import { letterSpacingOf } from "@/theme/input-letters";

export type TypedFieldProps = {
  /** What it reads at rest ("9:00", "3"). */
  value: string;
  /** `digits`: 0 to 9. `clock`: 0 to 9 and ":". Anything else is dropped as typed. */
  allow: "digits" | "clock";
  /** 2 for a number, 5 for a clock. */
  maxLength: number;
  /** The figure's width: 52 for a number, 108 for a clock. */
  width: number;
  /** On Done, return or blur, with what was typed. The caller parses it. */
  onCommit(typed: string): void;
  /** Every keystroke, filtered. */
  onDraft?(typed: string): void;
  onFocusChange?(focused: boolean): void;
  accessibilityLabel: string;
  /** iOS: the word on the bar over the number pad. Without it there is no bar, and a tap outside commits. */
  doneLabel?: string;
  /** Muted figures (a number stepper before its pair means something). */
  muted?: boolean;
};

/** What a stepper may do to its field: focus it (the adjustable row's activate action). */
export type TypedFieldHandle = { focus(): void };

/** The smallest touch target; the drawn field is 42 (a 38 line and its ring), so a wrapper makes up the rest. */
const MIN_TARGET = 44;

const FILTER = { digits: /[^0-9]/g, clock: /[^0-9:]/g } as const;
/** The focus ring's width: drawn as a border that is transparent at rest, so the figure never moves. */
const RING = 2;
/** The lab's padding, 2 by 6, less the ring. */
const PAD_X = 6 - RING;

/**
 * A stepper's number, tapped and typed (round 2 §6). At rest it reads as the
 * number it replaced; on focus a lavender ring shows it is a field and its text
 * is selected, so the first key replaces it. While focused it holds its own
 * text; on blur it commits and goes back to showing `value`. Keeping the row
 * above the keyboard is the screen's job.
 */
export function TypedField({
  value,
  allow,
  maxLength,
  width,
  onCommit,
  onDraft,
  onFocusChange,
  accessibilityLabel,
  doneLabel,
  muted = false,
  ref: handle,
}: TypedFieldProps & { ref?: Ref<TypedFieldHandle> }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const ref = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(value);
  const barId = useId();
  const withBar = Platform.OS === "ios" && doneLabel !== undefined;
  useImperativeHandle(handle, () => ({ focus: () => ref.current?.focus() }), []);

  return (
    <Pressable
      onPress={() => ref.current?.focus()}
      accessible={false}
      style={{ minHeight: MIN_TARGET, justifyContent: "center" }}
    >
      <TextInput
        ref={ref}
        value={focused ? text : value}
        onChangeText={(t) => {
          const typed = t.replace(FILTER[allow], "");
          setText(typed);
          onDraft?.(typed);
        }}
        onFocus={() => {
          setText(value);
          setFocused(true);
          onFocusChange?.(true);
        }}
        onBlur={() => {
          setFocused(false);
          onCommit(text);
          onFocusChange?.(false);
        }}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        maxLength={maxLength}
        autoComplete="off"
        autoCorrect={false}
        inputAccessoryViewID={withBar ? barId : undefined}
        accessibilityLabel={accessibilityLabel}
        {...caretColors(Colors[scheme])}
        underlineColorAndroid="transparent"
        allowFontScaling={false}
        className={cn(
          objectType.stepperFigure,
          muted ? "text-content-muted dark:text-content-muted-dark" : "text-content dark:text-content-dark",
          focused ? "border-action-face dark:border-action-face-dark" : "border-transparent",
        )}
        // Inline: react-native-css maps a className `text-*` alignment on a TextInput and throws on render.
        style={{
          width: width + PAD_X * 2 + RING * 2,
          textAlign: "center",
          borderWidth: RING,
          borderRadius: 12,
          paddingHorizontal: PAD_X,
          paddingVertical: 0,
          includeFontPadding: false,
          ...letterSpacingOf(-0.6), // stepperFigure's own tracking, named so a reused view cannot keep another
        }}
      />
      {withBar ? (
        <InputAccessoryView nativeID={barId}>
          <View className="flex-row justify-end border-t-[2px] border-border bg-canvas-subtle px-[16px] py-[6px] dark:border-border-dark dark:bg-canvas-subtle-dark">
            <Pressable
              onPress={() => ref.current?.blur()}
              accessibilityRole="button"
              hitSlop={8}
              className="min-h-[40px] justify-center px-[4px] active:opacity-60"
            >
              <ThemedText type="label" className="text-accent dark:text-accent-dark">
                {doneLabel}
              </ThemedText>
            </Pressable>
          </View>
        </InputAccessoryView>
      ) : null}
    </Pressable>
  );
}
