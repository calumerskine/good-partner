import { cn } from "@/utils/cn";
import { Text, type TextProps } from "react-native";

const baseClasses = "text-content dark:text-content-dark";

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
  /** Difficulty / reflection tag. Removed in Task 8 with its last user. */
  statusBadge: "text-[12px] leading-4 font-gabarito-bold uppercase tracking-[0.8px]",
  /** Ledger row number — tabular figures so the column of days aligns. */
  ledgerNumber: "text-[14px] leading-[20px] font-gabarito-semi-bold tabular-nums",

  button: "text-[19px] leading-[24px] font-gabarito-bold",
  /** Bare `<ThemedText>` — body copy, so an unstyled string is never orphaned. */
  default: "text-[16px] leading-[24px] font-gabarito",
} as const;

export type TextVariant = keyof typeof typeClasses;

export type ThemedTextProps = TextProps & {
  type?: TextVariant;
};

export function ThemedText({
  className,
  type = "default",
  ...rest
}: ThemedTextProps) {
  return (
    <Text className={cn(baseClasses, typeClasses[type], className)} {...rest} />
  );
}
