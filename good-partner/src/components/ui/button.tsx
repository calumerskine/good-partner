import { Pressable } from "react-native";
import { cn } from "@/utils/cn";
import { ThemedText } from "../themed-text";

type ButtonProps = {
  children: React.ReactNode;
  onPress: () => void;
  className?: string;
  variant?: "primary" | "outline" | "text" | "destructive";
  size?: "small" | "medium" | "large";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  iconSize?: number;
};

const buttonVariants = {
  primary: "bg-primary dark:bg-primary-dark text-canvas dark:text-canvas-dark",
  outline:
    "bg-transparent border border-primary dark:border-primary-dark text-primary dark:text-primary-dark",
  text: "bg-transparent text-primary dark:text-primary-dark",
  destructive: "bg-transparent border border-red-500/45",
};

const baseButtonClasses = "w-full py-5 rounded-2xl";

const textColors = {
  primary: "text-content-dark dark:text-content-dark",
  outline: "text-primary dark:text-primary-dark",
  text: "text-primary dark:text-primary-dark",
  destructive: "text-red-500",
};

export function Button({
  children,
  onPress,
  className,
  variant = "primary",
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      className={cn(baseButtonClasses, buttonVariants[variant], className)}
    >
      <ThemedText
        type="button"
        className={cn("text-center", textColors[variant])}
      >
        {children}
      </ThemedText>
    </Pressable>
  );
}
