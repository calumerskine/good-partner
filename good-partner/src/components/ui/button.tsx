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
  primary: "bg-primary",
  outline: "bg-transparent border border-primary",
  text: "bg-transparent",
};

const textButtonVariants = {
  primary: "text-background",
  outline: "text-primary",
  text: "text-primary",
};

const baseButtonClasses = "w-full py-5 rounded-2xl";

export function Button({
  children,
  onPress,
  className,
  variant = "primary",
}: ButtonProps) {
  const textColor = variant === "text" ? "text" : "backgroundElement";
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
