import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";

type ActionCardProps = {
  /** Overline above the title, e.g. "Today's action". */
  eyebrow?: string;
  /** Pinned to the eyebrow's right — the duration, a status tag. */
  meta?: React.ReactNode;
  title: string;
  body?: string;
  /** The "why this matters" note, set off by a rule in the accent colour. */
  aside?: { label?: string; body: string } | null;
  className?: string;
};

/**
 * The day's action, set as a page rather than a boxed card: the
 * title is the largest thing on the screen and everything else is a rule and
 * a label around it.
 *
 * It sits directly on the canvas.
 */
export function ActionCard({
  eyebrow,
  meta,
  title,
  body,
  aside,
  className,
}: ActionCardProps) {
  const scheme = useColorScheme();
  const accent = Colors[scheme === "dark" ? "dark" : "light"].accent;

  return (
    <View className={cn("gap-6", className)}>
      {eyebrow || meta ? (
        <View className="flex-row items-center justify-between gap-3">
          {eyebrow ? (
            <ThemedText
              type="overline"
              className="flex-shrink text-content-muted dark:text-content-muted-dark"
            >
              {eyebrow}
            </ThemedText>
          ) : (
            <View />
          )}
          {meta}
        </View>
      ) : null}

      <View className="gap-2">
        <ThemedText type="heading">{title}</ThemedText>
        {body ? (
          <ThemedText type="body" className="text-content dark:text-content-dark">
            {body}
          </ThemedText>
        ) : null}
      </View>

      {aside ? (
        <View
          className="gap-2 pl-4"
          style={{ borderLeftWidth: 2, borderLeftColor: accent }}
        >
          {aside.label ? (
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {aside.label}
            </ThemedText>
          ) : null}
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {aside.body}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}
