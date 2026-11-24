import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";

/**
 * The back of a card from the program's deck (`.cardback`): the periwinkle
 * wash, a 2px outline in its slab shade and the two-shapes mark, 96px, in
 * lavender. It fills its parent; the caller sizes it to the card it backs.
 *
 * At rest for now: it shows during a draw or a flip, which are Tasks 22–23.
 * It never takes a touch.
 */
export function CardBack() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-1 items-center justify-center rounded-[20px] border-[2px] border-action-soft-ledge bg-action-soft dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
    >
      <Icon name="pair" size={96} color={Families.action[scheme].face} />
    </View>
  );
}
