import clsx from "clsx";
import { Text, type TextProps } from "react-native";

import { ThemeColor } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

const typeClasses = {
  default: "text-base font-gabarito leading-6",
  title: "text-5xl font-gabarito-semi-bold leading-[52px]",
  small: "text-sm font-gabarito-medium leading-5",
  smallBold: "text-sm font-gabarito-bold leading-5",
  subtitle: "text-[32px] font-gabarito-semi-bold leading-[44px]",
  link: "text-sm leading-[30px]",
  linkPrimary: "text-sm leading-[30px] text-[#3c87f7]",
  code: "font-mono text-xs font-medium android:font-gabarito-bold",
  button: "text-xl font-gabarito-medium leading-6",
} as const;

export type ThemedTextProps = TextProps & {
  type?: keyof typeof typeClasses;
  themeColor?: ThemeColor;
};

export function ThemedText({
  className,
  style,
  type = "default",
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      className={clsx("font-gabarito", typeClasses[type], className)}
      style={[
        type !== "linkPrimary" && { color: theme[themeColor ?? "text"] },
        style,
      ]}
      {...rest}
    />
  );
}
