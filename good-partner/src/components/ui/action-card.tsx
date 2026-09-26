import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { resolveVisualStyle, type VisualStyle } from "@/utils/theme/visual-style";

type ActionCardProps = {
  /** Overline above the title, e.g. "Today's action". */
  eyebrow?: string;
  /** Pinned to the eyebrow's right — the duration, a status tag. */
  meta?: React.ReactNode;
  title: string;
  body?: string;
  /** The "why this matters" note, set off by a rule in the accent colour. */
  aside?: { label?: string; body: string } | null;
  /** Per-item overrides authored in Sanity. */
  style?: VisualStyle | null;
  className?: string;
};

/**
 * The day's action, set as a page rather than a boxed card: the
 * title is the largest thing on the screen and everything else is a rule and
 * a label around it.
 *
 * With no tint authored it sits directly on the canvas. A tinted
 * item boxes itself instead, which is the exception an editor reaches for to
 * mark one action out from the others.
 */
export function ActionCard({
  eyebrow,
  meta,
  title,
  body,
  aside,
  style,
  className,
}: ActionCardProps) {
  const scheme = useColorScheme();
  const visual = resolveVisualStyle(style);
  const accent = Colors[scheme === "dark" ? "dark" : "light"][visual.accentToken];
  const tinted = visual.surfaceClass !== "bg-surface dark:bg-surface-dark";

  return (
    <View
      className={cn(
        "gap-6",
        tinted &&
          `rounded-card border border-border dark:border-border-dark p-5 ${visual.surfaceClass}`,
        className,
      )}
    >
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
