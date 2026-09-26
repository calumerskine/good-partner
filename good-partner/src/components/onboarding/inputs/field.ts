import { cn } from "@/utils/cn";
import { cardClasses } from "@/components/ui/card";

/**
 * The one text-field box in the app, used by the quiz's text and number fields
 * and the sign-up fields. The box is `cardClasses`, so focus reads the same as
 * a selected option: the border thickens to the accent.
 *
 * Height matches the 52px button, so a field and the CTA under it line up.
 * `face` is the one per-field difference: the number field wants tabular figures.
 */
export function fieldClasses(focused: boolean, face?: string) {
  return cn(
    cardClasses(focused),
    // 14 + 24 + 14 = 52; the active border's extra pixel comes out of padding.
    focused ? "py-[13px]" : "py-[14px]",
    "text-base leading-6 min-h-[52px] text-content dark:text-content-dark",
    face,
  );
}
