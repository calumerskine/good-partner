import { cn } from "@/utils/cn";
import { Text, type TextProps } from "react-native";

const baseClasses = "text-content dark:text-content-dark";

/**
 * One typeface — the system font, so SF Pro on iOS and Roboto on Android — and
 * no `font-*` family class anywhere: hierarchy is size and weight alone.
 *
 *   headings  — bold, tracked tight (negative letter-spacing grows with size).
 *   body      — regular, 1.5 line height.
 *   overline  — small uppercase label with slight positive tracking; the
 *     section eyebrows, counters and tags.
 */
const typeClasses = {
  /** Screen-opening headline. One per screen. */
  display: "text-[32px] leading-[38px] font-bold tracking-[-0.6px]",
  /** The card headline — the action's own name. */
  heading: "text-[26px] leading-[32px] font-bold tracking-[-0.4px]",
  /** The program's name — present, but never louder than the day's action. */
  subhead: "text-xl leading-[26px] font-bold tracking-[-0.2px]",
  /** The day numeral. Its size is the whole point; nothing else competes. */
  numeral: "text-[64px] leading-[68px] font-bold tracking-[-1.5px]",

  body: "text-base leading-6",
  /** Secondary copy: the sentence under a heading, a hint, an error. */
  caption: "text-[14px] leading-[21px]",
  /** A name or a control's label — the thing you read *and* act on. */
  label: "text-[15px] leading-[22px] font-semibold",

  /** Counters, durations, section eyebrows. */
  overline: "text-[12px] leading-4 font-semibold uppercase tracking-[0.8px]",
  /** Difficulty / reflection tag. Same shape as overline, heavier presence. */
  statusBadge: "text-[12px] leading-4 font-bold uppercase tracking-[0.8px]",
  /** Ledger row number — tabular figures so the column of days aligns. */
  ledgerNumber: "text-[14px] leading-5 font-semibold tabular-nums",

  button: "text-base leading-5 font-bold",
  /** Bare `<ThemedText>` — body copy, so an unstyled string is never orphaned. */
  default: "text-base leading-6",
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
