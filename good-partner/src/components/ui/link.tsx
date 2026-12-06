import { Pressable, View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { objectType, ThemedText } from "../themed-text";
import { useOnNavy } from "./navy";
import { Spinner } from "./spinner";

export type LinkTone = "accent" | "quiet" | "danger";

type LinkProps = {
  onPress: () => void;
  children: React.ReactNode;
  className?: string;
  /** Default `accent`. `quiet` and `danger` are the lab's text links under a
   *  card or in a sheet (`.r1links`): 15/20 SemiBold, at least 40 tall. */
  tone?: LinkTone;
  /** Dimmed, no press, announced as disabled. */
  disabled?: boolean;
  /** Its request is running: no press, announced as busy, a spinner beside the words (what `Button`'s `loading`
   *  shows). `quiet` and `danger` only. */
  busy?: boolean;
  /** `accent` only: the link inside a quiet row (the lab's `.quietrow .link`), 14/20 SemiBold and underlined. */
  underline?: boolean;
  /** The press leaves the app for a URL: announced as a link. Otherwise it is an action (Not today, Swap, Sign
   *  out), announced as a button. */
  external?: boolean;
};

/** Complete literals, so Tailwind can read each class. */
const QUIET_TEXT = {
  paper: "text-content-muted dark:text-content-muted-dark",
  navy: "text-navy-muted dark:text-navy-muted-dark",
} as const;
const DANGER_TEXT = "text-danger dark:text-danger-dark";

/**
 * A text link. `accent`: an overline in the lavender text colour; on navy the
 * lavender would not read, so it takes the navy ink and an underline to stay a
 * link. `quiet`: muted, for the secondary ways out (Swap, Not today, Sign
 * out). `danger`: the same in danger (Delete account).
 */
export function Link({
  onPress,
  children,
  className,
  tone = "accent",
  disabled = false,
  busy = false,
  underline = false,
  external = false,
}: LinkProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const quietish = tone !== "accent";
  const spinning = busy && quietish;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={external ? "link" : "button"}
      hitSlop={
        quietish
          ? { top: 2, bottom: 2, left: 11, right: 11 }
          : { top: 10, bottom: 10, left: 20, right: 20 }
      }
      className={cn(
        "items-center active:opacity-60",
        quietish && "min-h-[40px] justify-center px-[2px]",
        spinning && "flex-row gap-[8px]",
        disabled && !busy && "opacity-50",
        className,
      )}
      disabled={disabled || busy}
      accessibilityState={{ disabled: disabled || busy, busy }}
    >
      {spinning ? <Spinner color={tone === "danger" ? Colors[scheme].danger : Colors[scheme].contentMuted} /> : null}
      {tone === "accent" && underline ? (
        <ThemedText
          className={cn(
            objectType.rowLink,
            "underline",
            onNavy ? "text-navy-ink dark:text-navy-ink-dark" : "text-accent dark:text-accent-dark",
          )}
        >
          {children}
        </ThemedText>
      ) : tone === "accent" ? (
        <ThemedText
          type="overline"
          className={
            onNavy
              ? "text-navy-ink underline dark:text-navy-ink-dark"
              : "text-accent dark:text-accent-dark"
          }
        >
          {children}
        </ThemedText>
      ) : (
        <ThemedText
          className={cn(
            objectType.link,
            tone === "danger" ? DANGER_TEXT : QUIET_TEXT[onNavy ? "navy" : "paper"],
          )}
        >
          {children}
        </ThemedText>
      )}
    </Pressable>
  );
}

/** The quiet links under a card or in a sheet: centred, wrapping, 4 by 22 apart. */
export function LinkRow({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-row flex-wrap justify-center gap-x-[22px] gap-y-[4px]">{children}</View>
  );
}
