import type { ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";

/**
 * The back of a card from the program's deck (`.cardback`): the periwinkle
 * wash, a 2px outline in its slab shade and the two-shapes mark, 96px, in
 * lavender. It fills its parent; the caller sizes it to the card it backs.
 *
 * `children` make it a small back, for the five cards of a week ahead: the
 * big mark gives way to what the caller says of the card (its dimension and
 * its minutes), on the same wash and outline at a smaller radius.
 *
 * `panel`: a back that lies on the page and takes the height of what it holds,
 * laid out from the top left with a 16 dp margin (tomorrow's card, face down).
 *
 * At rest for now: it shows during a draw or a flip, which are Tasks 22–23.
 * It never takes a touch.
 */
export function CardBack({ children, panel = false }: { children?: ReactNode; panel?: boolean }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const small = children !== undefined;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={
        panel
          ? "gap-[12px] rounded-[16px] border-[2px] border-action-soft-ledge bg-action-soft p-[14px] dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
          : small
            ? "flex-1 items-center justify-center gap-[6px] rounded-[12px] border-[2px] border-action-soft-ledge bg-action-soft dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
            : "flex-1 items-center justify-center rounded-[20px] border-[2px] border-action-soft-ledge bg-action-soft dark:border-action-soft-ledge-dark dark:bg-action-soft-dark"
      }
    >
      {small ? children : <Icon name="pair" size={96} color={Families.action[scheme].face} />}
    </View>
  );
}
