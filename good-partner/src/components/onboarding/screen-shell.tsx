import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ArrivalScope } from "@/components/animation";
import { useStepInert } from "@/components/onboarding/step-motion";
import { useHudInsets } from "@/components/stage/stage";
import { NavyScreen } from "@/components/ui/navy";
import { ScreenGutter, Spacing } from "@/theme";

type ScreenShellProps = {
  children: ReactNode;
  /** The program's stack, at the region's top-right edge, outside the scroll. */
  deck?: ReactNode;
  /** The night ground under the content: welcome only (spec §1.3). */
  night?: boolean;
  /** Drawn under the content, over the whole region: welcome's field. */
  backdrop?: ReactNode;
};

/**
 * A step's content and nothing else. The back icon, the quiz bar and the
 * footer button are the step's HUD (`useStepHud`), drawn by the onboarding
 * scene outside the camera; this only lays the content out between them.
 *
 * The scroll view sits between the HUD's top row and its footer rather than
 * under them, so content never scrolls behind the chrome and neither needs a
 * ground of its own. The gaps are the reference's `.phone .body`: 16 above,
 * 24 between blocks, 24 below.
 *
 * It is the arrival's scope: a touch-down anywhere in it lands every pending
 * `content-rise` and data beat inside (`ArrivalScope`).
 */
export function ScreenShell({ children, deck, night = false, backdrop }: ScreenShellProps) {
  const hud = useHudInsets();
  // The deck stays where it is while the step on it changes: an outgoing
  // step's deck is not drawn (the incoming step's sits in the same place), but
  // stays laid out, so a card going back to it can find it.
  const inert = useStepInert();
  const content = (
    <ArrivalScope>
      {backdrop}
      <View className="flex-1" style={{ paddingTop: hud.top, paddingBottom: hud.bottom }}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            gap: Spacing.lg,
            paddingTop: Spacing.md,
            paddingBottom: Spacing.lg,
            paddingHorizontal: ScreenGutter,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      </View>
      {deck != null && inert ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0 }]}>
          {deck}
        </View>
      ) : (
        deck
      )}
    </ArrivalScope>
  );
  return night ? <NavyScreen>{content}</NavyScreen> : content;
}
