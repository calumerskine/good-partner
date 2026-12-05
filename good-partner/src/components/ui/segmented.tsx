import { View } from "react-native";
import Animated from "react-native-reanimated";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useMarkerPop } from "./select-mark";

export type SegmentedProps<T extends string> = {
  label: string;
  /** Two to four; the callers have three. */
  options: { value: T; label: string }[];
  value: T | null;
  onChange(v: T): void;
};

/**
 * Three choices side by side, one picked (the lab's `segR1`): the setup
 * screen's two questions fit one screen this way. The tick says "picked"
 * without relying on colour. Seen many times in a row, so it is quick: the
 * press and the tick's `select-mark` pop, nothing else.
 */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <View className="gap-[8px]">
      <ThemedText type="overline">{label}</ThemedText>
      <View className="flex-row gap-[8px]" accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => (
          <SegmentOption
            key={o.value}
            label={o.label}
            selected={value === o.value}
            onPress={() => {
              if (value !== o.value) onChange(o.value);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function SegmentOption({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const pop = useMarkerPop(selected);
  return (
    <Ledge
      tone="soft"
      family="neutral"
      selected={selected}
      onPress={onPress}
      haptic={selected ? "none" : "select"}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      className="flex-1"
      faceClassName="min-h-[64px] items-center justify-center px-[6px] py-[10px]"
    >
      <ThemedText className={cn("text-center", objectType.segment, selected && FAMILY.action.inkText)}>
        {label}
      </ThemedText>
      {selected ? (
        <Animated.View
          pointerEvents="none"
          className="absolute right-[6px] top-[6px] h-[16px] w-[16px] items-center justify-center rounded-pill bg-action-face dark:bg-action-face-dark"
          style={pop}
        >
          <Icon name="check" size={11} color={Families.action[scheme].on} />
        </Animated.View>
      ) : null}
    </Ledge>
  );
}
