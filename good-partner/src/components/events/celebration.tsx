import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";

type CelebrationProps = {
  /** The mark being made — the ruler. Sits above the numeral because the
   *  numeral is a caption on it, not the other way round. */
  visual?: React.ReactNode;
  /** Rendered behind everything, pointer-events off. The program wash. */
  background?: React.ReactNode;
  /**
   * The figure earned. Omitted for the program itself, which has no ordinal —
   * there it is the count of days, which the tier supplies itself.
   */
  numeral?: string;
  heading: string;
  body?: string;
  /** Anything between the copy and the CTA — the reflection picker. */
  children?: React.ReactNode;
  cta: string;
  onDismiss: () => void;
};

/**
 * The shell every celebration screen uses.
 *
 * The mark of the moment is the numeral in the accent — the same figure the
 * ruler on Today counts to, at display size. The soft-tinted circle with a
 * trophy in it that used to sit here is app-chrome from a different system:
 * it says "achievement unlocked" where this says "day nine".
 *
 * Everything arrives in reading order rather than at once, so the screen
 * composes itself in front of the user instead of appearing fully formed. The
 * CTA is last on purpose — it should not be pressable before the mark it is
 * acknowledging has landed.
 */
export function Celebration({
  visual,
  background,
  numeral,
  heading,
  body,
  children,
  cta,
  onDismiss,
}: CelebrationProps) {
  const reduceMotion = useReduceMotion();
  // One knob: with reduce motion on, every element still mounts, just without
  // the cascade. `FadeIn` at duration 0 lands on the same end state.
  const step = reduceMotion ? 0 : Motion.stagger.base;
  const duration = reduceMotion ? 0 : Motion.duration.base;

  return (
    <Screen
      padding={{ top: 32 }}
      background={background}
      footer={
        <FadeIn delay={step * 4} duration={duration}>
          <Button onPress={onDismiss}>{cta}</Button>
        </FadeIn>
      }
    >
      <View className="flex-1 justify-center gap-6">
        {visual ? (
          <FadeIn delay={0} duration={duration} slide={false}>
            {visual}
          </FadeIn>
        ) : null}

        {numeral ? (
          <FadeIn delay={step} duration={duration}>
            <ThemedText
              type="numeral"
              className="text-accent dark:text-accent-dark"
            >
              {numeral}
            </ThemedText>
          </FadeIn>
        ) : null}

        <FadeIn delay={step * 2} duration={duration}>
          <View className="gap-2">
            <ThemedText type="display">{heading}</ThemedText>
            {body ? (
              <ThemedText
                type="body"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {body}
              </ThemedText>
            ) : null}
          </View>
        </FadeIn>

        {children ? (
          <FadeIn delay={step * 3} duration={duration}>
            {children}
          </FadeIn>
        ) : null}
      </View>
    </Screen>
  );
}
