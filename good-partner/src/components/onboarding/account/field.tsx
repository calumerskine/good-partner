import { useEffect, useRef, useState, type Ref } from "react";
import { AccessibilityInfo, Platform, TextInput, View, type TextStyle } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { fadeAway, nudgeIn } from "@/components/animation";
import { ThemedText, objectType } from "@/components/themed-text";
import { useRegionHeading } from "@/components/stage/region";
import { InlineNotice } from "@/components/ui/inline-notice";
import type { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import type { NoticeReason } from "./machine";
import { splitAround } from "./text-parts";
import { caretColors } from "@/theme/caret";
import { letterSpacingOf } from "@/theme/input-letters";

// The look of a field, copied from the onboarding's `inputs/field.tsx` (S3a's; only contract files cross slices):
// a card-shaped box with a 2 px border that is the state, a lavender focus ring drawn over it, danger on error.

function fieldClasses(error: boolean, face?: string) {
  return cn(
    "min-h-[52px] rounded-card border-[2px] bg-card dark:bg-card-dark",
    "text-content dark:text-content-dark",
    error ? "border-danger dark:border-danger-dark" : "border-card-ledge dark:border-card-ledge-dark",
    face,
  );
}

/** On Android a TextInput's own padding beats the classes; an explicit style wins on both. */
const inputStyle: TextStyle = { paddingHorizontal: 14, paddingVertical: 12, includeFontPadding: false, textAlignVertical: "center", ...letterSpacingOf() };
const codeInputStyle: TextStyle = { ...inputStyle, textAlign: "center", ...letterSpacingOf(10) };

/** `field-focus`: lavender over `dur-fast` on focus; an error takes it away at once. Reduce Motion: snap. */
function FocusRing({ focused, error }: { focused: boolean; error: boolean }) {
  const reduceMotion = useReduceMotion();
  const on = focused && !error;
  const ring = useSharedValue(on ? 1 : 0);
  const hadError = useRef(error);
  useEffect(() => {
    const errorChanged = hadError.current !== error;
    hadError.current = error;
    cancelAnimation(ring);
    if (reduceMotion || errorChanged) {
      ring.set(on ? 1 : 0);
      return;
    }
    ring.set(withTiming(on ? 1 : 0, { duration: Motion.duration.fast, easing: Motion.easing.out }));
  }, [on, error, reduceMotion, ring]);
  const style = useAnimatedStyle(() => ({ opacity: ring.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      className="absolute inset-0 rounded-card border-[2px] border-action-face dark:border-action-face-dark"
      style={style}
    />
  );
}

/**
 * The line under a field in error: the lab's `.fielderr`, a plain danger `meta` line (no glyph: the field's own
 * border turns danger too, and the words say what is wrong). It stands where the lab's stack puts it: 12 under the
 * email field (`.stack.g12`), 8 under the code (`.stack`).
 */
export function FieldError({ message, center = false }: { message: string | null; center?: boolean }) {
  if (!message) return null;
  return (
    <Animated.View
      entering={nudgeIn}
      exiting={fadeAway}
      accessibilityLiveRegion="polite"
      className={center ? "mt-[8px]" : "mt-[12px]"}
    >
      <ThemedText
        type="meta"
        role="alert"
        className={cn("text-danger dark:text-danger-dark", center && "text-center")}
      >
        {message}
      </ThemedText>
    </Animated.View>
  );
}

type EmailFieldProps = {
  value: string;
  onChange(text: string): void;
  onSubmit(): void;
  placeholder: string;
  /** The line under the field, or null. */
  error: string | null;
  editable?: boolean;
  inputRef?: Ref<TextInput>;
};

/** The account step's and sign-in's one email field. */
export function EmailField({ value, onChange, onSubmit, placeholder, error, editable = true, inputRef }: EmailFieldProps) {
  const [focused, setFocused] = useState(false);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View>
      <View>
        <TextInput
          {...caretColors(Colors[scheme])}
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={Colors[scheme].contentMuted}
          accessibilityLabel={placeholder}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="go"
          editable={editable}
          // Dimmed by the caller while it cannot be used (a request out, a failed save): said, not only shown.
          accessibilityState={{ disabled: !editable }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={fieldClasses(!!error, "font-gabarito text-[16px] leading-[24px]")}
          style={inputStyle}
        />
        <FocusRing focused={focused} error={!!error} />
      </View>
      <FieldError message={error} />
    </View>
  );
}

type CodeFieldProps = {
  value: string;
  onChange(digits: string): void;
  label: string;
  placeholder: string;
  error: string | null;
  editable?: boolean;
};

/** Six digits, centred and spaced wide (the lab's `.codefield`). Anything but a digit is dropped as it is typed. */
export function CodeField({ value, onChange, label, placeholder, error, editable = true }: CodeFieldProps) {
  const [focused, setFocused] = useState(false);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View>
      <View>
        <TextInput
          {...caretColors(Colors[scheme])}
          value={value}
          onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, 6))}
          placeholder={placeholder}
          placeholderTextColor={Colors[scheme].contentMuted}
          accessibilityLabel={label}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          editable={editable}
          // Dimmed by the caller while it cannot be used (a request out, a failed save): said, not only shown.
          accessibilityState={{ disabled: !editable }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={fieldClasses(!!error, objectType.stepperFigure)}
          // Centred by `style`: react-native-css throws on a TextInput's className alignment (native-style-mapping.check).
          style={codeInputStyle}
        />
        <FocusRing focused={focused} error={!!error} />
      </View>
      <FieldError message={error} center />
    </View>
  );
}

/** The lab's `orLineR1`: a muted word between two hairlines. */
export function OrLine({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-[12px]" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View className="h-[2px] flex-1 bg-border dark:bg-border-dark" />
      <ThemedText type="meta">{label}</ThemedText>
      <View className="h-[2px] flex-1 bg-border dark:bg-border-dark" />
    </View>
  );
}

/** A screen's one title (the region's heading) and the line under it, with `{email}` in bold (`stepHeadR1`). */
export function Head({ title, body, email }: { title: string; body?: string; email?: string }) {
  const heading = useRegionHeading();
  return (
    <View className="gap-[8px]">
      <ThemedText ref={heading} type="display" accessibilityRole="header">
        {title}
      </ThemedText>
      {body ? (
        <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
          {splitAround(body, "email", email ?? "").map((part, i) =>
            part.bold ? (
              <ThemedText key={i} type="body" className="font-gabarito-bold text-content dark:text-content-dark">
                {part.text}
              </ThemedText>
            ) : (
              part.text
            ),
          )}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** A request failed: said in place above the controls that retry it, and told to VoiceOver (it has no live region). */
export function FailureNotice({ message }: { message: string | null }) {
  useEffect(() => {
    if (message && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return message ? <InlineNotice message={message} /> : null;
}

/** The line a failure shows (10 §4.7), from the account and sign-in copy. */
export function failureLine(reason: NoticeReason, copy: Copy["onboarding"]): string {
  switch (reason) {
    case "rateLimited":
      return copy.account.rateLimited;
    case "noAccount":
      return copy.signIn.noAccount;
    case "badCode":
      return copy.signIn.codeError;
    case "expired":
      return copy.signIn.expired;
    case "saveFailed":
      return copy.account.saveFailed;
    default:
      return copy.account.failed;
  }
}
