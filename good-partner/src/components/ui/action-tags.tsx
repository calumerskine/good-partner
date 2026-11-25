import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import type { ActionTagsData } from "@/utils/action/action-tags";
import { EffortBars, type EffortTone } from "./effort-meter";
import { Icon } from "./icon";

/** Text classes by ground. Complete literals, so Tailwind can read each one. */
const TEXT: Record<EffortTone, string> = {
  navy: "text-navy-muted dark:text-navy-muted-dark",
  paper: "text-content-muted dark:text-content-muted-dark",
  back: "text-action-ink dark:text-action-ink-dark",
};

/**
 * The one caption line under an action: `clock 15 min · chat A conversation ·
 * ▮▮▮`. Minutes and moment are left out when the action has none; the effort
 * is the three bars with no word, so the line stays one line at large type
 * (it wraps rather than truncates above font scale 1.3).
 *
 * Purely visual and hidden from the accessibility tree: its host says the same
 * thing once, by appending `tags.a11y` to its own label. It has no motion; it
 * arrives and leaves with the face it is printed on.
 */
export function ActionTags({
  tags,
  tone,
}: {
  tags: ActionTagsData;
  tone: EffortTone;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const iconColor =
    tone === "navy"
      ? Colors[scheme].navyMuted
      : tone === "back"
        ? Families.action[scheme].ink
        : Colors[scheme].contentMuted;
  // An action with no estimate, moment or intensity has no line at all.
  if (tags.minutes === null && tags.moment === null && tags.effort === null)
    return null;
  return (
    <View
      className="flex-row flex-wrap items-center gap-x-[12px] gap-y-[4px]"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {tags.minutes === null ? null : (
        <View className="flex-row items-center gap-[4px]">
          <Icon name="clock" size={16} color={iconColor} />
          <ThemedText type="caption" className={TEXT[tone]}>
            {tags.minutes}
          </ThemedText>
        </View>
      )}
      {tags.moment === null ? null : (
        <View className="flex-row items-center gap-[4px]">
          <Icon name={tags.moment.icon} size={16} color={iconColor} />
          <ThemedText type="caption" className={TEXT[tone]}>
            {tags.moment.label}
          </ThemedText>
        </View>
      )}
      {tags.effort === null ? null : (
        <EffortBars filled={tags.effort.level} tone={tone} />
      )}
    </View>
  );
}
