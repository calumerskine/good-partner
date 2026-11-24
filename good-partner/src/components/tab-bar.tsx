import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";

type Tab = "today" | "profile";

type TabBarProps = {
  active: Tab;
  onChange: (t: Tab) => void;
  labels: { today: string; profile: string };
};

const TABS: { id: Tab; icon: IconName }[] = [
  { id: "today", icon: "calendar" },
  { id: "profile", icon: "user" },
];

/** The reference's bottom padding, kept as a floor where there is no home indicator. */
const BOTTOM_FLOOR = 22;

/**
 * The JS tab bar (`tabbar` in `parts.js`, `.tabbar` / `.tab` in `ledge.css`),
 * drawn in the stage's HUD. Card ground closed by the 2px `card-ledge` edge;
 * each tab a 48px tile, the active one lavender with a white glyph. No haptic:
 * a tab is navigation, not a change to the record.
 */
export function TabBar({ active, onChange, labels }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row justify-around border-t-2 border-card-ledge bg-card pt-[8px] dark:border-card-ledge-dark dark:bg-card-dark"
      style={{ paddingBottom: Math.max(insets.bottom, BOTTOM_FLOOR) }}
    >
      {TABS.map((tab) => {
        const on = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={labels[tab.id]}
            testID={`tab-${tab.id}`}
            onPress={() => onChange(tab.id)}
            className="min-w-[88px] items-center gap-[4px]"
          >
            <View
              className={
                on
                  ? "h-[48px] w-[48px] items-center justify-center rounded-card bg-action-face dark:bg-action-face-dark"
                  : "h-[48px] w-[48px] items-center justify-center rounded-card"
              }
            >
              <Icon
                name={tab.icon}
                size={24}
                color={on ? Families.action[scheme].on : Colors[scheme].contentMuted}
              />
            </View>
            <ThemedText
              className={
                on
                  ? "text-[12px] leading-[16px] font-gabarito-medium text-content dark:text-content-dark"
                  : "text-[12px] leading-[16px] font-gabarito-medium text-content-muted dark:text-content-muted-dark"
              }
            >
              {labels[tab.id]}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}
