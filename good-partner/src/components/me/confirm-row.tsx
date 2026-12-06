import type { ReactNode } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/components/ui/link";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";

export type ConfirmRowProps = {
  text: string;
  /** "Enter the code": opens the claim sheet on its code. */
  enterCode: string;
  /** "Use a different address": opens the claim sheet on its address. */
  otherAddress: string;
  onEnterCode(): void;
  onOtherAddress(): void;
};

/**
 * Something worth knowing that is not an alarm (the lab's `quietRowR1`): an email still to confirm. The address is
 * confirmed only by the six-digit code typed on this device (ledger ruling 30), so the row's two ways on are the
 * code and another address; sending the code again lives in the code sheet.
 */
export function ConfirmRow({ text, enterCode, otherAddress, onEnterCode, onOtherAddress }: ConfirmRowProps): ReactNode {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="flex-row items-start gap-[12px] rounded-[16px] bg-accent-soft px-[16px] py-[14px] dark:bg-accent-soft-dark">
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-[22px] justify-center">
        <Icon name="mail" size={20} color={Colors[scheme].accent} />
      </View>
      <View className="flex-1 items-start gap-[4px]">
        <ThemedText type="label">{text}</ThemedText>
        {/* 20 pt between wrapped lines: each link's 10 pt vertical hitSlop must not reach the other's (review 18 M9). */}
        <View className="flex-row flex-wrap gap-x-[20px] gap-y-[20px]">
          <Link underline onPress={onEnterCode}>
            {enterCode}
          </Link>
          <Link underline onPress={onOtherAddress}>
            {otherAddress}
          </Link>
        </View>
      </View>
    </View>
  );
}
