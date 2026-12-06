import type { ReactNode } from "react";
import { Platform, Pressable, Switch, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";

/** Half opacity for a switch that cannot be changed here (`.switchrow.inert`). */
const INERT_OPACITY = 0.5;

export type SwitchRowProps = {
  label: string;
  on: boolean;
  /** It cannot be changed here (notifications are not allowed): flat, half-strength, no press. */
  inert: boolean;
  onToggle(next: boolean): void;
};

/**
 * A setting that is on or off (the lab's `switchRowR1`): a flat row, the native switch the control. The setting rows
 * that open a sheet are F5's `ChoiceRow` (Rulings §9). iOS's switch makes its own selection haptic; Android's makes
 * none, so `select` there only.
 */
export function SwitchRow({ label, on, inert, onToggle }: SwitchRowProps): ReactNode {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const toggle = (next: boolean) => {
    if (inert) return;
    if (Platform.OS === "android") haptics.select();
    onToggle(next);
  };
  return (
    <Pressable
      onPress={() => toggle(!on)}
      disabled={inert}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: inert ? false : on, disabled: inert }}
      className="min-h-[60px] flex-row items-center gap-[12px] rounded-[16px] bg-card px-[16px] py-[12px] dark:bg-card-dark"
    >
      <ThemedText
        type="label"
        className={cn("flex-1", inert && "text-content-muted dark:text-content-muted-dark")}
      >
        {label}
      </ThemedText>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents={inert ? "none" : "auto"}
        style={inert ? { opacity: INERT_OPACITY } : undefined}
      >
        <Switch
          value={inert ? false : on}
          disabled={inert}
          onValueChange={toggle}
          // Off is the lab's `.switch.off` (`--border-strong`), not the platform's grey; iOS fills it only through
          // `ios_backgroundColor`.
          trackColor={{ true: Colors[scheme].accent, false: Colors[scheme].borderStrong }}
          ios_backgroundColor={Colors[scheme].borderStrong}
        />
      </View>
    </Pressable>
  );
}
