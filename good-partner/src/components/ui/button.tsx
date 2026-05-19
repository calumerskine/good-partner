import { Pressable } from "react-native";
import { cn } from "@/utils/cn";
import { ThemedText } from "../themed-text";

type ButtonProps = {
  children: React.ReactNode;
  onPress: () => void;
  className?: string;
  variant?: "primary" | "outline" | "text";
  size?: "small" | "medium" | "large";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  iconSize?: number;
};

const buttonVariants = {
  primary: "bg-[--color-text]",
  outline: "bg-transparent border border-[--color-text]",
  text: "bg-transparent",
};

const buttonTextThemeColor = {
  primary: "background",
  outline: "text",
  text: "text",
} as const;

const baseButtonClasses = "w-full py-5 rounded-2xl";

export function Button({
  children,
  onPress,
  className,
  variant = "primary",
}: ButtonProps) {
  const textColor = buttonTextThemeColor[variant];
  return (
    <Pressable
      onPress={onPress}
      className={cn(baseButtonClasses, buttonVariants[variant], className)}
    >
      <ThemedText type="button" themeColor={textColor} className="text-center">
        {children}
      </ThemedText>
    </Pressable>
  );
}
