import { useOnNavy } from "@/components/ui/navy";
import { cn } from "@/utils/cn";
import type { Ref } from "react";
import { Text, type TextProps } from "react-native";

const baseClasses = "text-content dark:text-content-dark";
/** Inside a `NavyCard` or `NavyScreen`: the same in both schemes. A caller's
 *  own colour class (`text-navy-muted`) still wins. */
const onNavyClasses = "text-navy-ink dark:text-navy-ink-dark";

/** `overline` and `meta` are muted unless the caller says otherwise (D §6). */
const mutedClasses = "text-content-muted dark:text-content-muted-dark";
const onNavyMutedClasses = "text-navy-muted dark:text-navy-muted-dark";

/**
 * One typeface, Gabarito, six static weights, each registered as its own
 * family, and this is the only file that names one. Weight is the family
 * (`font-gabarito-bold`), never a `font-bold` class: Android cannot synthesise
 * a weight for a custom face, so a weight class renders Regular there.
 *
 * The v1 scale (design §6, the lab's `body[data-type="r1"]` rules): six
 * content roles and three control styles. Every value is a complete literal,
 * so Tailwind sees each class and `fonts.check.mjs` can read the ramp as text.
 *
 * The button is 19px Bold on purpose: white on lavender is 3.12:1 and passes
 * only as large text.
 */
const typeClasses = {
  /** The stage on Today, and nowhere else. */
  todayTitle: "text-[26px] leading-[32px] font-gabarito-extra-bold tracking-[-0.4px]",
  /** Screen title, one per screen. */
  display: "text-[32px] leading-[38px] font-gabarito-extra-bold tracking-[-0.6px]",
  /** Section title: a stage theme, an action title, a sheet title. */
  subhead: "text-[20px] leading-[26px] font-gabarito-extra-bold tracking-[-0.2px]",
  /** Eyebrow, sentence case. Muted by default. */
  overline: "text-[14px] leading-[20px] font-gabarito-medium",
  body: "text-[16px] leading-[24px] font-gabarito",
  /** "4 stages · 20 actions", tile captions, counts. Muted by default. */
  meta: "text-[13px] leading-[18px] font-gabarito-medium",

  /** Control: a name you read and act on. */
  label: "text-[16px] leading-[22px] font-gabarito-medium",
  /** Control: a button's label. */
  button: "text-[19px] leading-[24px] font-gabarito-bold",
  /** Control: a column of figures, tabular so it aligns. */
  ledgerNumber: "text-[14px] leading-[20px] font-gabarito-semi-bold tabular-nums",
  /** Bare `<ThemedText>`: body, so an unstyled string is never orphaned. */
  default: "text-[16px] leading-[24px] font-gabarito",
} as const;

/**
 * Text that belongs to an object (a chart's figure, a stepper's number, a
 * lined field, the letter) rather than to the content scale. It still names
 * its family only here. Put a value on a `ThemedText` (`type="default"`)
 * through `className`, or on a `TextInput`.
 */
export const objectType = {
  stepperFigure: "text-[32px] leading-[38px] font-gabarito-extra-bold tracking-[-0.6px] tabular-nums",
  linedInput: "text-[17px] leading-[33px] font-gabarito",
  letter: "text-[19px] leading-[34px] font-gabarito-medium",
  chartName: "text-[12px] leading-[16px] font-gabarito-medium",
  chartScore: "text-[15px] leading-[18px] font-gabarito-extra-bold tabular-nums",
  chartGain: "text-[13px] leading-[18px] font-gabarito-bold tabular-nums",
  chartFlag: "text-[12px] leading-[16px] font-gabarito-bold",
  tileNumber: "text-[20px] leading-[24px] font-gabarito-black",
  tileNumberFlat: "text-[18px] leading-[22px] font-gabarito-extra-bold",
  tileNumberLg: "text-[22px] leading-[26px] font-gabarito-black",
  tileNumberLgLater: "text-[22px] leading-[26px] font-gabarito-extra-bold",
  deltaWas: "text-[22px] leading-[26px] font-gabarito-semi-bold tabular-nums",
  deltaNow: "text-[22px] leading-[26px] font-gabarito-extra-bold tabular-nums",
  deltaWasNight: "text-[24px] leading-[28px] font-gabarito-semi-bold tabular-nums",
  deltaNowNight: "text-[24px] leading-[28px] font-gabarito-extra-bold tabular-nums",
  segment: "text-[15px] leading-[19px] font-gabarito-semi-bold",
  link: "text-[15px] leading-[20px] font-gabarito-semi-bold",
  /** A line set over a card (`.aboveline`): Today's carried-over line. */
  aboveLine: "text-[15px] leading-[22px] font-gabarito-semi-bold",
  /** A fact with its icon (`.metax`): the intro's "4-6 minutes" and "No wrong answers". */
  metaFact: "text-[14px] leading-[18px] font-gabarito-medium",
  /** The one link inside a quiet row (the lab's `.quietrow .link`), underlined by `Link`'s `underline`. */
  rowLink: "text-[14px] leading-[20px] font-gabarito-semi-bold",
  settingValue: "text-[17px] leading-[22px] font-gabarito-extra-bold tabular-nums",
} as const;

export type TextVariant = keyof typeof typeClasses;
export type ObjectType = keyof typeof objectType;

const MUTED: ReadonlySet<TextVariant> = new Set<TextVariant>(["overline", "meta"]);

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
  const muted = MUTED.has(type);
  return (
    <Text
      // Base colour, then the muted colour, then the variant, then the caller:
      // `twMerge` keeps the last of a group, so a caller's colour still wins.
      className={cn(
        onNavy ? onNavyClasses : baseClasses,
        muted && (onNavy ? onNavyMutedClasses : mutedClasses),
        typeClasses[type],
        className,
      )}
      {...rest}
    />
  );
}
