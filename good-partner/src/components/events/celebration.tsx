import { View } from "react-native";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";

type CelebrationProps = {
  /**
   * The figure earned. Omitted for the program itself, which has no number —
   * finishing is the whole quantity.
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
 */
export function Celebration({
  numeral,
  heading,
  body,
  children,
  cta,
  onDismiss,
}: CelebrationProps) {
  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 justify-center gap-6">
        {numeral ? (
          <ThemedText
            type="numeralSerif"
            className="text-accent dark:text-accent-dark"
          >
            {numeral}
          </ThemedText>
        ) : null}

        <View className="gap-3">
          <ThemedText type="displaySerif">{heading}</ThemedText>
          {body ? (
            <ThemedText
              type="bodySans"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {body}
            </ThemedText>
          ) : null}
        </View>

        {children}
      </View>

      <Button onPress={onDismiss}>{cta}</Button>
    </Screen>
  );
}
