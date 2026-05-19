import clsx from "clsx";
import { View, type ViewProps } from "react-native";
import type { ThemeColor } from "@/constants/theme";

const bgColorClasses: Record<ThemeColor, string> = {
  text:               "bg-[--color-text]",
  background:         "bg-[--color-bg]",
  backgroundElement:  "bg-[--color-bg-element]",
  backgroundSelected: "bg-[--color-bg-selected]",
  textSecondary:      "bg-[--color-text-secondary]",
};

export type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

export function ThemedView({ style, className, type, ...otherProps }: ThemedViewProps) {
  return (
    <View
      className={clsx(bgColorClasses[type ?? "background"], className)}
      style={style}
      {...otherProps}
    />
  );
}
