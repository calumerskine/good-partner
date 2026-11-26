import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  TextInput as RNTextInput,
  View,
} from "react-native";
import {
  FieldFocusRing,
  fieldClasses,
  fieldInputStyle,
} from "@/components/onboarding/inputs/field";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { LINE_MAX } from "@/utils/program/line";

type CardLineProps = {
  value: string;
  onChange: (text: string) => void;
  /** Spoken for the field: "A line about this day, optional". */
  label: string;
  /** "{n} left", filled; null until the last 20. */
  counter: string | null;
  /** Focus the field as it mounts: the sheet opened to write. */
  autoFocus?: boolean;
};

/** One ruled line of the stock. */
const RULE = 24;
const RULES = 4;
const INSET = 12;

/**
 * The card line (spec §4): lined white card stock holding the line, in the
 * kept-day sheet. A multiline field on the shipped field box, with four faint
 * rules under its lines; focus is the field's lavender ring, with no slab.
 * 140 characters at most, and the counter shows in the last 20 and is announced
 * when it appears. The text goes nowhere but the field and the draft.
 */
export function CardLine({
  value,
  onChange,
  label,
  counter,
  autoFocus = false,
}: CardLineProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [focused, setFocused] = useState(false);

  // The counter is said once, as it appears, not on every keystroke after.
  const counterShown = counter !== null;
  const wasShown = useRef(counterShown);
  useEffect(() => {
    if (counterShown && !wasShown.current && counter) {
      AccessibilityInfo.announceForAccessibility(counter);
    }
    wasShown.current = counterShown;
  }, [counterShown, counter]);

  return (
    <View className="gap-[4px]">
      <View>
        <RNTextInput
          accessibilityLabel={label}
          className={cn(fieldClasses({}), "bg-canvas dark:bg-canvas-dark")}
          style={[
            fieldInputStyle,
            { minHeight: INSET * 2 + RULE * RULES + 4, lineHeight: RULE },
          ]}
          multiline
          textAlignVertical="top"
          maxLength={LINE_MAX}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
        />
        <View
          pointerEvents="none"
          className="absolute inset-x-[16px] top-[14px]"
        >
          {Array.from({ length: RULES }, (_, i) => (
            <View
              key={i}
              style={{
                height: RULE,
                borderBottomWidth: 1,
                borderBottomColor: Colors[scheme].borderStrong,
                opacity: 0.35,
              }}
            />
          ))}
        </View>
        <FieldFocusRing focused={focused} error={false} />
      </View>
      {counter ? (
        <ThemedText
          type="caption"
          accessibilityLiveRegion="polite"
          className="self-end text-content-muted dark:text-content-muted-dark"
        >
          {counter}
        </ThemedText>
      ) : null}
    </View>
  );
}
