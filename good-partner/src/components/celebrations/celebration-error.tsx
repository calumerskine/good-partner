import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useModalOverlay } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { ScreenGutter } from "@/theme";

type CelebrationErrorProps = {
  heading: string;
  body: string;
  cta: string;
  onBack: () => void;
};

/**
 * The celebration that could not be built (flows/celebrations-profile.md
 * §5.2): opaque paper over the table, always — even for the finale — and a
 * `StateView`: "Couldn't load your celebration. Your day is still kept." with
 * "Back to Today". It sits in the stage's overlay layer, so it takes the world
 * away from the screen reader while it is up.
 */
export function CelebrationError({ heading, body, cta, onBack }: CelebrationErrorProps) {
  useModalOverlay(true);
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityViewIsModal
      className="absolute inset-0 justify-center bg-canvas dark:bg-canvas-dark"
      style={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: ScreenGutter,
      }}
    >
      <StateView kind="error" heading={heading} body={body} action={{ label: cta, onPress: onBack }} />
    </View>
  );
}
