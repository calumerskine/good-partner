import { useOnNavy } from "@/components/ui/navy";
import { cn } from "@/utils/cn";
import type { Ref } from "react";
import { Text, type TextProps } from "react-native";

const baseClasses = "text-content dark:text-content-dark";
/** Inside a `NavyCard` or `NavyScreen`: the same in both schemes. A caller's
 *  own colour class (`text-navy-muted`) still wins. */
const onNavyClasses = "text-navy-ink dark:text-navy-ink-dark";

/**
 * One typeface — Gabarito, six static weights, each registered as its own
 * family — and this is the only file that names one. Weight is the family
 * (`font-gabarito-bold`), never a `font-bold` class: Android cannot synthesise
 * a weight for a custom face, so a weight class renders Regular there.
 *
 *   display / heading — ExtraBold, tracked tight.
 *   numeral           — Black; the day number.
 *   body / caption    — Regular.
 *   overline          — a small SemiBold label in sentence case, no tracking.
 *   button            — 19px Bold, on purpose: white on lavender is 3.12:1 and
 *     passes only as large text.
 */
const typeClasses = {
  /** Screen-opening headline. One per screen. */
  display:
    "text-[40px] leading-[44px] font-gabarito-extra-bold tracking-[-1px]",
  /** The card headline — the action's own name. */
  heading:
    "text-[24px] leading-[30px] font-gabarito-extra-bold tracking-[-0.3px]",
  /** The program's name — present, but never louder than the day's action. */
  subhead: "text-[20px] leading-[26px] font-gabarito-semi-bold",
  /** The day numeral. Its size is the whole point; nothing else competes. */
  numeral: "text-[64px] leading-[64px] font-gabarito-black tracking-[-2px]",

  body: "text-[16px] leading-[24px] font-gabarito",
  /** Secondary copy: the sentence under a heading, a hint, an error. */
  caption: "text-[14px] leading-[20px] font-gabarito",
  /** A name or a control's label — the thing you read *and* act on. */
  label: "text-[16px] leading-[22px] font-gabarito-medium",

  /** Counters, durations, section eyebrows. Sentence case. */
  overline: "text-[14px] leading-[20px] font-gabarito-semi-bold",
  /** Ledger row number — tabular figures so the column of days aligns. */
  ledgerNumber: "text-[14px] leading-[20px] font-gabarito-semi-bold tabular-nums",

  button: "text-[19px] leading-[24px] font-gabarito-bold",
  /** Bare `<ThemedText>` — body copy, so an unstyled string is never orphaned. */
  default: "text-[16px] leading-[24px] font-gabarito",
} as const;

export type TextVariant = keyof typeof typeClasses;

export type ThemedTextProps = TextProps & {
  type?: TextVariant;
  /** Passed through to the `Text` (a region's heading takes focus by it). */
  ref?: Ref<Text>;
};

export function ThemedText({
  className,
  type = "default",
  ...rest
}: ThemedTextProps) {
  const onNavy = useOnNavy();
  return (
    <Text
      className={cn(
        onNavy ? onNavyClasses : baseClasses,
        typeClasses[type],
        className,
      )}
      {...rest}
    />
  );
}
