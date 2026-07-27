import { cn } from "@/utils/cn";
import { Text, type TextProps } from "react-native";

const baseClasses = "font-gabarito text-content dark:text-content-dark";

const typeClasses = {
  default: "text-base font-gabarito leading-6 tracking-wide",
  title: "text-5xl font-gabarito-semi-bold leading-[52px]",
  small: "text-sm font-gabarito-medium leading-5 tracking-wide",
  eyebrow: "text-xs font-gabarito-bold leading-4 uppercase tracking-widest",
  smallBold: "text-sm font-gabarito-bold leading-5 tracking-wide",
  subtitle: "text-3xl font-gabarito-semi-bold leading-[44px]",
  /** Card-scale heading — `subtitle` is display-sized and overwhelms a card. */
  cardTitle: "text-2xl font-gabarito-bold leading-8 tracking-tight",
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
    <Text className={cn(baseClasses, typeClasses[type], className)} {...rest} />
  );
}
