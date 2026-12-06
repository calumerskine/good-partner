import { Pressable } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

/**
 * A shared part (promoted from S2's `components/program/` in wave 4; used by the program screen, its done sheet and
 * the next-program screen). A text control that acts in place (opens a sheet, switches a sheet into writing): F5's `Link` look, but
 * announced as a button and able to be disabled. `accent`: the `Link` default (overline, lavender). `quiet`:
 * the lab's `.r1links` (15/20 semibold, muted, at least 40 tall).
 */
export function TextAction({
  onPress,
  children,
  tone = "accent",
  disabled = false,
}: {
  onPress(): void;
  children: string;
  tone?: "accent" | "quiet";
  disabled?: boolean;
}) {
  const quiet = tone === "quiet";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={
        quiet
          ? { top: 2, bottom: 2, left: 11, right: 11 }
          : { top: 10, bottom: 10, left: 20, right: 20 }
      }
      className={cn(
        "items-center",
        quiet && "min-h-[40px] justify-center px-[2px]",
        disabled ? "opacity-50" : "active:opacity-60",
      )}
    >
      {quiet ? (
        <ThemedText
          className={cn(
            objectType.link,
            "text-content-muted dark:text-content-muted-dark",
          )}
        >
          {children}
        </ThemedText>
      ) : (
        <ThemedText
          type="overline"
          className="text-accent dark:text-accent-dark"
        >
          {children}
        </ThemedText>
      )}
    </Pressable>
  );
}
