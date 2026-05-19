import clsx from "clsx";
import { Text, type TextProps } from "react-native";
import type { ThemeColor } from "@/constants/theme";

const typeClasses = {
  default:     "text-base font-gabarito leading-6",
  title:       "text-5xl font-gabarito-semi-bold leading-[52px]",
  small:       "text-sm font-gabarito-medium leading-5",
  smallBold:   "text-sm font-gabarito-bold leading-5",
  subtitle:    "text-[32px] font-gabarito-semi-bold leading-[44px]",
  link:        "text-sm leading-[30px]",
  linkPrimary: "text-sm leading-[30px] text-[#3c87f7]",
  code:        "font-mono text-xs font-medium android:font-gabarito-bold",
  button:      "text-xl font-gabarito-medium leading-6",
} as const;

const textColorClasses: Record<ThemeColor, string> = {
  text:               "text-[--color-text]",
  background:         "text-[--color-bg]",
  backgroundElement:  "text-[--color-bg-element]",
  backgroundSelected: "text-[--color-bg-selected]",
  textSecondary:      "text-[--color-text-secondary]",
};

export type ThemedTextProps = TextProps & {
  type?:       keyof typeof typeClasses;
  themeColor?: ThemeColor;
};

export function ThemedText({
  className,
  style,
  type = "default",
  themeColor,
  ...rest
}: ThemedTextProps) {
  return (
    <Text
      className={clsx(
        "font-gabarito",
        typeClasses[type],
        type !== "linkPrimary" && textColorClasses[themeColor ?? "text"],
        className,
      )}
      style={style}
      {...rest}
    />
  );
}
