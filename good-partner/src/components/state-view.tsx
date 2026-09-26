import { View } from "react-native";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import type { ScreenState } from "@/utils/sanity/types/pages";

type StateViewProps = {
  /** CMS copy. May be missing entirely, or missing individual fields. */
  state?: ScreenState;
  /** Local copy used per-field wherever the CMS has nothing. */
  fallback: ScreenState;
  /** Omit to render without a button. */
  onPress?: () => void;
};

/**
 * Full-screen empty / blocked / error state. Falls back field by field rather
 * than object by object, so a partially filled CMS document can never render a
 * blank screen.
 */
export function StateView({ state, fallback, onPress }: StateViewProps) {
  const heading = state?.heading ?? fallback.heading;
  const body = state?.body ?? fallback.body;
  const cta = state?.cta ?? fallback.cta;

  return (
    <Screen
      padding={{ top: 32 }}
      footer={cta && onPress ? <Button onPress={onPress}>{cta}</Button> : null}
    >
      {/* Left-aligned, like every other screen. A centred column of small text
          is the house style of an error dialog; this is still a page. */}
      <View className="flex-1 justify-center gap-2">
        {heading ? <ThemedText type="heading">{heading}</ThemedText> : null}
        {body ? (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {body}
          </ThemedText>
        ) : null}
      </View>
    </Screen>
  );
}
