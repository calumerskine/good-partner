import { cn } from "@/utils/cn";
import { Text, type TextProps } from "react-native";

const baseClasses = "text-content dark:text-content-dark";

/**
 * Three roles, and the rule for choosing between them:
 *
 *   editorial (serif) — the words a person feels: the action's name, a
 *     celebration, the day numeral. Single weight, display sizes only; it has
 *     no bold and thins out below ~20px.
 *   gabarito (sans)   — everything a person reads or operates.
 *   space-mono        — everything a person *counts*: day numbers, durations,
 *     status tags. Tabular by nature, so a column of them lines up.
 *
 * Serif line heights are tight (roughly 1.05×) on purpose — Instrument Serif
 * has short descenders and RN's default leading leaves it floating.
 */
const typeClasses = {
  /** Screen-opening headline. One per screen. */
  displaySerif: "font-editorial text-[42px] leading-[44px] tracking-tight",
  /** The card headline — the action's own name. */
  headingSerif: "font-editorial text-[34px] leading-[36px] tracking-tight",
  /** The program's name — present, but never louder than the day's action. */
  subheadSerif: "font-editorial text-[26px] leading-[30px] tracking-tight",
  /** The day numeral. Its size is the whole point; nothing else competes. */
  numeralSerif: "font-editorial text-[64px] leading-[64px] tracking-tight",
  bodySans: "font-gabarito text-base leading-6",
  /** Data label: counters, durations, section eyebrows. */
  labelMono: "font-space-mono text-[11px] leading-4 uppercase tracking-[1.6px]",
  /** Difficulty / reflection tag. Same face as labelMono, heavier presence. */
  statusBadge: "font-space-mono text-[11px] leading-4 uppercase tracking-[1.4px]",
  /** Ledger row number — mono so the column of days aligns. */
  ledgerNumber: "font-space-mono text-sm leading-5 tracking-tight",

  default: "text-base font-gabarito leading-6 tracking-wide",
  title: "text-5xl font-gabarito-semi-bold leading-[52px]",
  small: "text-sm font-gabarito-medium leading-5 tracking-wide",
  eyebrow: "text-xs font-gabarito-bold leading-4 uppercase tracking-widest",
  smallBold: "text-sm font-gabarito-bold leading-5 tracking-wide",
  subtitle: "text-3xl font-gabarito-semi-bold leading-[44px]",
  /** Card-scale heading — `subtitle` is display-sized and overwhelms a card. */
  cardTitle: "text-2xl font-gabarito-bold leading-8 tracking-tight",
  link: "font-gabarito-medium text-sm leading-[30px] text-primary dark:text-primary-dark tracking-wide",
  code: "font-mono text-sm",
  button: "text-base font-gabarito-bold leading-5 tracking-[1.2px] uppercase",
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
