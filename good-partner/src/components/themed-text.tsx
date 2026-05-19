import clsx from "clsx";
import { Text, type TextProps } from "react-native";

const baseClasses = "font-gabarito text-content dark:text-content-dark";

const typeClasses = {
  default: "text-base font-gabarito leading-6 tracking-wide",
  title: "text-5xl font-gabarito-semi-bold leading-[52px]",
  small: "text-sm font-gabarito-medium leading-5 tracking-wide",
  smallBold: "text-sm font-gabarito-bold leading-5 tracking-wide",
  subtitle: "text-[32px] font-gabarito-semi-bold leading-[44px]",
  link: "text-sm leading-[30px] text-primary dark:text-primary-dark tracking-wide",
  code: "font-mono text-sm",
  button: "text-xl font-gabarito-medium leading-6 tracking-wider uppercase",
} as const;

export type ThemedTextProps = TextProps & {
  type?: keyof typeof typeClasses;
};

export function ThemedText({
  className,
  type = "default",
  ...rest
}: ThemedTextProps) {
  return (
    <Text
      className={clsx(baseClasses, typeClasses[type], className)}
      {...rest}
    />
  );
}
