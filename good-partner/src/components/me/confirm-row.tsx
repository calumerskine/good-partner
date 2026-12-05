import { useEffect, type ReactNode } from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { ME_SENT_FADE_MS } from "./motion";

export type ConfirmRowProps = {
  text: string;
  link: string;
  /** Once a link is on its way: "Sent to {email}". Stays for the life of the region. */
  sent: string | null;
  /** A resend in flight: the link takes no press. */
  pending: boolean;
  /** A failed resend's notice, under the row. */
  failed: string | null;
  onResend(): void;
};

/**
 * Something worth knowing that is not an alarm (the lab's `quietRowR1`): an email still to confirm, with one quiet
 * way to act on it. The link gives way to the sent line in a quick cross-fade: the link fades out as the line fades
 * in over `ME_SENT_FADE_MS` (a cut under Reduce Motion).
 */
export function ConfirmRow({ text, link, sent, pending, failed, onResend }: ConfirmRowProps): ReactNode {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  // A polite live region on Android; iOS has none, so it is told once.
  useEffect(() => {
    if (sent && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(sent);
  }, [sent]);
  return (
    <View className="gap-[12px]">
      <View className="flex-row items-start gap-[12px] rounded-[16px] bg-accent-soft px-[16px] py-[14px] dark:bg-accent-soft-dark">
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-[22px] justify-center">
          <Icon name="mail" size={20} color={Colors[scheme].accent} />
        </View>
        <View className="flex-1 items-start gap-[4px]">
          <ThemedText type="label">{text}</ThemedText>
          {sent !== null ? (
            <Animated.View
              key="sent"
              entering={reduceMotion ? undefined : FadeIn.duration(ME_SENT_FADE_MS)}
              accessibilityLiveRegion="polite"
            >
              <ThemedText type="meta" className="text-accent dark:text-accent-dark">
                {sent}
              </ThemedText>
            </Animated.View>
          ) : (
            <Animated.View
              key="link"
              exiting={reduceMotion ? undefined : FadeOut.duration(ME_SENT_FADE_MS)}
              pointerEvents={pending ? "none" : "auto"}
              style={pending ? { opacity: 0.5 } : undefined}
            >
              <Link underline onPress={() => (pending ? undefined : onResend())}>
                {link}
              </Link>
            </Animated.View>
          )}
        </View>
      </View>
      {failed !== null ? <Notice text={failed} /> : null}
    </View>
  );
}
