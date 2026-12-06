import { useState } from "react";
import { Platform, TextInput, View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { LINED, RULE, ruleOffsets } from "./paper-rules";
import { caretColors } from "@/theme/caret";
import { letterSpacingOf } from "@/theme/input-letters";

export type LinedFieldProps = {
  value: string;
  onChange(t: string): void;
  placeholder: string;
  limit: number;
  accessibilityLabel: string;
  /** "12 left", from copy; drawn under the box when given. */
  counter?: (left: number) => string;
  /** `page`: 236 tall, the free text. `sheet`: 104, the note in a sheet. */
  size?: "page" | "sheet";
  /** Takes focus (and the keyboard) when it mounts: a note opened for writing. */
  autoFocus?: boolean;
};

const BORDER = 2;
/**
 * How far iOS sets a multiline `TextInput`'s words below where CSS (and a `Text`) sets them at the same line
 * height: it puts the whole extra leading above the glyphs rather than half above and half below. At 17/33 that
 * is (33 - 1.2 x 17) / 2 = 6.3; measured on the simulator, 6.3 below the lab's baseline, the rules running
 * through the letters. iOS only (unmeasured on Android). The field is drawn this much higher (a transform, so the box keeps the lab's size).
 */
const INPUT_DROP = Platform.OS === "ios" ? 6.3 : 0;
const PAD = {
  page: { minHeight: 236, paddingTop: 5, paddingHorizontal: 16, paddingBottom: 12 },
  sheet: { minHeight: 104, paddingTop: 4, paddingHorizontal: 14, paddingBottom: 12 },
} as const;

/**
 * Lined paper you write on (the lab's `linedFieldR1` and the sheet's
 * `.notefield`): rules every 33 behind the text, and the box grows with the
 * text so the rules stay under the lines.
 */
export function LinedField({
  value,
  onChange,
  placeholder,
  limit,
  accessibilityLabel,
  counter,
  size = "page",
  autoFocus = false,
}: LinedFieldProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [focused, setFocused] = useState(false);
  const [height, setHeight] = useState(0);
  const pad = PAD[size];
  return (
    <View className="gap-[6px]">
      <View
        className={cn(
          "rounded-[16px] bg-card dark:bg-card-dark",
          focused ? "border-action-face dark:border-action-face-dark" : "border-card-ledge dark:border-card-ledge-dark",
        )}
        style={{ borderWidth: BORDER }}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height - BORDER * 2)}
      >
        {/* Clipped to the box's inner curve, as the lab's ruled background is: a rule near an edge stops at it. */}
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden", borderRadius: 16 - BORDER }}
        >
          {ruleOffsets(height, LINED.first, LINED.every).map((y) => (
            <View
              key={y}
              className="bg-border dark:bg-border-dark"
              style={{ position: "absolute", left: 0, right: 0, top: y, height: RULE }}
            />
          ))}
        </View>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={Colors[scheme].contentMuted}
          maxLength={limit}
          autoFocus={autoFocus}
          multiline
          scrollEnabled={false}
          textAlignVertical="top"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={accessibilityLabel}
          {...caretColors(Colors[scheme])}
          className={cn(objectType.linedInput, "text-content dark:text-content-dark")}
          style={{ ...pad, ...letterSpacingOf(), minHeight: pad.minHeight - BORDER * 2, transform: [{ translateY: -INPUT_DROP }] }}
        />
      </View>
      {counter ? (
        <ThemedText type="meta" className="text-right" accessibilityLiveRegion="polite">
          {counter(limit - value.length)}
        </ThemedText>
      ) : null}
    </View>
  );
}
