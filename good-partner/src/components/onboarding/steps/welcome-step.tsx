import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { Rise, RiseSettled } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { ScreenGutter, Spacing } from "@/theme";
import { ONB } from "../motion";
import { useStepHeading } from "../step-heading";
import { WelcomeGlow } from "../welcome-glow";
import { WelcomeRing } from "../welcome-ring";
import type { StepProps } from "../wizard";

const LOGO = require("@/assets/images/splash-icon.png");

/**
 * Step 1 (§4.4; still `welcome`): the night ground, the still glow, the ring
 * round the logo at 75% of 216, then the title (its line break is the CMS's)
 * and the tagline, centred across and set from the top, as the lab's stage. The HUD's footer sits on the same axis. The ring
 * and the copy's rise play on the first Welcome only; coming back, all is at
 * rest. The art is hidden from the screen reader; the title is the heading.
 */
export function WelcomeStep({ s, dimensions }: StepProps) {
  const copy = useCopy().onboarding.welcome;
  const scheme = useColorScheme();
  const win = useWindowDimensions();
  const heading = useStepHeading();
  const [first] = useState(() => s.dir === "jump");
  const size = Math.min(ONB.welcome.ring, win.width - 2 * ScreenGutter);
  return (
    <ScreenShell night>
      {/* Light glyphs on the navy ground; dark mode already has them. */}
      {scheme !== "dark" ? <StatusBar style="light" /> : null}
      <View className="flex-1" style={{ gap: Spacing.lg }}>
        <View
          className="items-center justify-center"
          style={{ height: ONB.welcome.art, marginTop: ONB.welcome.artTop, marginBottom: ONB.welcome.artBelow }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <WelcomeGlow />
          <WelcomeRing dimensions={dimensions.map((d) => d.id)} size={size} play={first} />
          <Image
            source={LOGO}
            contentFit="contain"
            style={{ width: ONB.welcome.logo, height: ONB.welcome.logo }}
            accessibilityIgnoresInvertColors
          />
        </View>
        <RiseSettled settled={!first}>
          <View className="items-center gap-[12px]">
            <Rise index={1}>
              <ThemedText ref={heading} type="display" accessibilityRole="header" className="text-center">
                {copy.title}
              </ThemedText>
            </Rise>
            <Rise index={2}>
              <ThemedText type="body" className="text-center text-navy-muted dark:text-navy-muted-dark">
                {copy.tagline}
              </ThemedText>
            </Rise>
          </View>
        </RiseSettled>
      </View>
    </ScreenShell>
  );
}
